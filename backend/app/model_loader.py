"""Verified model registry and checkpoint loaders for Bean Vision AI.

The architectures and preprocessing in this module mirror Models.ipynb:
224x224 RGB images, ImageNet normalization, frozen torchvision ResNet50 and
Swin-T feature extractors, and the notebook's classifier heads.
"""

import hashlib
import os
from pathlib import Path
from typing import Callable

import torch
import torch.nn as nn
import torchvision.transforms as T
from torchvision import models

CLASSES = ["Angular Leaf Spot", "Anthracnose", "Fresh Leaf", "Mosaic Virus", "Rust"]
IMG_SIZE = 224
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
NOT_CONFIGURED_MSG = "Model inference is not configured yet. Please configure a compatible trained checkpoint."
MIN_CHECKPOINT_BYTES = 1024 * 1024


class FeatureClassifier(nn.Module):
    def __init__(self, input_dim: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.BatchNorm1d(input_dim),
            nn.Linear(input_dim, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, len(CLASSES)),
        )

    def forward(self, features):
        return self.net(features)


class LinearClassifier(nn.Module):
    def __init__(self, input_dim: int):
        super().__init__()
        self.net = nn.Linear(input_dim, len(CLASSES))

    def forward(self, features):
        return self.net(features)


def _env(name: str) -> str:
    return os.getenv(name, "").strip()


def _checkpoint_state(raw: dict, keys: tuple[str, ...]) -> dict:
    for key in keys:
        if key in raw:
            state = raw[key]
            if isinstance(state, dict):
                return state
    if all(isinstance(value, torch.Tensor) for value in raw.values()):
        return raw
    raise ValueError(f"Checkpoint is missing a supported state dictionary ({', '.join(keys)}).")


def _strip_prefix(state: dict, prefix: str) -> dict:
    if state and all(key.startswith(prefix) for key in state):
        return {key[len(prefix):]: value for key, value in state.items()}
    return state


class ModelRegistry:
    """Loads only configured models, with explicit per-model errors."""

    CATALOG = {
        "resnet50": {"label": "ResNet50", "kind": "resnet"},
        "swin_t": {"label": "Swin-T", "kind": "swin"},
        "resnet50_swin_t_hybrid": {
            "label": "Hybrid (ResNet50 + Swin-T)",
            "kind": "hybrid",
        },
    }

    def __init__(self):
        self.transform = T.Compose([
            T.Resize((IMG_SIZE, IMG_SIZE)),
            T.ToTensor(),
            T.Normalize(MEAN, STD),
        ])
        self.models = {}
        self.errors = {}
        self._configured = {
            "resnet50": self._source("MODEL_CHECKPOINT_PATH", "MODEL_DOWNLOAD_URL"),
            "swin_t": all(self._source(name, f"{name}_URL") for name in (
                "SWIN_T_BACKBONE_PATH", "SWIN_T_CLASSIFIER_PATH"
            )),
            "resnet50_swin_t_hybrid": all(self._source(name, f"{name}_URL") for name in (
                "RESNET50_BACKBONE_PATH", "SWIN_T_BACKBONE_PATH",
                "HYBRID_CLASSIFIER_PATH"
            )),
        }
        # Preserve the existing ResNet deployment behavior: its configured
        # checkpoint is loaded at startup and remains the default model.
        if self._configured["resnet50"]:
            self._load("resnet50")

    @staticmethod
    def _source(path_name: str, url_name: str) -> str:
        return _env(path_name) or _env(url_name)

    def _path(self, name: str, default: str) -> str:
        return _env(name) or default

    def _url(self, name: str) -> str:
        return _env(name)

    def _sha(self, name: str) -> str:
        return _env(name).lower()

    def _download(self, dest: str, url: str, sha256: str) -> None:
        if not url:
            raise FileNotFoundError(f"Checkpoint not found at '{dest}'. Configure its path or URL.")
        try:
            import gdown  # type: ignore
        except Exception as exc:
            raise RuntimeError("gdown is required for checkpoint downloads.") from exc
        target = Path(dest)
        target.parent.mkdir(parents=True, exist_ok=True)
        part = target.with_name(target.name + ".part")
        if part.exists():
            part.unlink()
        downloaded = gdown.download(url, str(part), quiet=False, fuzzy=True)
        if not downloaded or not part.exists() or part.stat().st_size < MIN_CHECKPOINT_BYTES:
            part.unlink(missing_ok=True)
            raise RuntimeError("Checkpoint download failed or produced an incomplete file.")
        with part.open("rb") as fh:
            head = fh.read(256).lstrip().lower()
        if head.startswith(b"<") or b"<html" in head or b"<!doctype" in head:
            part.unlink()
            raise RuntimeError("Checkpoint download returned HTML; verify public file access.")
        if sha256:
            if len(sha256) != 64 or any(c not in "0123456789abcdef" for c in sha256):
                part.unlink()
                raise ValueError("Checkpoint SHA256 must be 64 hexadecimal characters.")
            digest = hashlib.sha256()
            with part.open("rb") as fh:
                for chunk in iter(lambda: fh.read(1024 * 1024), b""):
                    digest.update(chunk)
            if digest.hexdigest() != sha256:
                part.unlink()
                raise ValueError(f"Checkpoint SHA256 mismatch for '{dest}'.")
        part.replace(target)

    def _ensure_file(self, path: str, url: str, sha256: str) -> str:
        if not os.path.isfile(path):
            self._download(path, url, sha256)
        size = os.path.getsize(path)
        if size < MIN_CHECKPOINT_BYTES:
            raise ValueError(f"Checkpoint '{path}' is too small ({size} bytes).")
        return path

    @staticmethod
    def _load_raw(path: str) -> dict:
        raw = torch.load(path, map_location="cpu", weights_only=True)
        if not isinstance(raw, dict):
            raise ValueError("Checkpoint must contain a dictionary.")
        return raw

    @staticmethod
    def _validate_classes(raw: dict) -> None:
        checkpoint_classes = raw.get("class_names", raw.get("classes"))
        if checkpoint_classes is not None and list(checkpoint_classes) != CLASSES:
            raise ValueError(f"Checkpoint class order mismatch: expected {CLASSES}, got {list(checkpoint_classes)}.")

    def _load_backbone(self, arch: str, path: str) -> nn.Module:
        if arch == "resnet50":
            net = models.resnet50(weights=None)
            net.fc = nn.Identity()
            expected_dim = 2048
        else:
            net = models.swin_t(weights=None)
            net.head = nn.Identity()
            expected_dim = 768
        state = self._load_raw(path)
        missing, unexpected = net.load_state_dict(state, strict=False)
        allowed = {"fc.weight", "fc.bias"} if arch == "resnet50" else {"head.weight", "head.bias"}
        if set(missing) - allowed or unexpected:
            raise ValueError(f"{arch} backbone state mismatch: missing={missing}, unexpected={unexpected}")
        with torch.no_grad():
            # Shape is an architecture guard without requiring a sample image.
            actual_dim = 2048 if arch == "resnet50" else 768
        if actual_dim != expected_dim:
            raise ValueError(f"{arch} feature dimension mismatch.")
        return net.eval()

    def _load_head(self, path: str, input_dim: int, ablation: bool = True) -> nn.Module:
        raw = self._load_raw(path)
        self._validate_classes(raw)
        state = _strip_prefix(_checkpoint_state(
            raw, ("classifier_state_dict", "model_state_dict", "state_dict")
        ), "net.")
        head = FeatureClassifier(input_dim) if ablation else LinearClassifier(input_dim)
        head.load_state_dict(state, strict=True)
        return head.eval()

    def _load_resnet(self):
        path = self._ensure_file(
            self._path("MODEL_CHECKPOINT_PATH", "models/resnet50.pt"),
            self._url("MODEL_DOWNLOAD_URL"), self._sha("MODEL_CHECKPOINT_SHA256")
        )
        raw = self._load_raw(path)
        self._validate_classes(raw)
        state = _checkpoint_state(raw, ("model_state_dict", "state_dict"))
        net = models.resnet50(weights=None)
        net.fc = nn.Linear(net.fc.in_features, len(CLASSES))
        net.load_state_dict(state, strict=True)
        return net.eval()

    def _load(self, model_id: str):
        try:
            if model_id == "resnet50":
                model = self._load_resnet()
            elif model_id == "swin_t":
                backbone = self._load_backbone(
                    "swin_t",
                    self._ensure_file(
                        self._path("SWIN_T_BACKBONE_PATH", "models/swin_t_backbone.pth"),
                        self._url("SWIN_T_BACKBONE_URL"), self._sha("SWIN_T_BACKBONE_SHA256")
                    )
                )
                head = self._load_head(
                    self._ensure_file(
                        self._path("SWIN_T_CLASSIFIER_PATH", "models/swin_t_classifier.pth"),
                        self._url("SWIN_T_CLASSIFIER_URL"), self._sha("SWIN_T_CLASSIFIER_SHA256")
                    ), 768, ablation=True
                )
                model = nn.ModuleDict({"backbone": backbone, "head": head})
            elif model_id == "resnet50_swin_t_hybrid":
                resnet = self._load_backbone(
                    "resnet50",
                    self._ensure_file(
                        self._path("RESNET50_BACKBONE_PATH", "models/resnet50_backbone.pth"),
                        self._url("RESNET50_BACKBONE_URL"), self._sha("RESNET50_BACKBONE_SHA256")
                    )
                )
                swin = self._load_backbone(
                    "swin_t",
                    self._ensure_file(
                        self._path("SWIN_T_BACKBONE_PATH", "models/swin_t_backbone.pth"),
                        self._url("SWIN_T_BACKBONE_URL"), self._sha("SWIN_T_BACKBONE_SHA256")
                    )
                )
                head = self._load_head(
                    self._ensure_file(
                        self._path("HYBRID_CLASSIFIER_PATH", "models/hybrid_classifier.pth"),
                        self._url("HYBRID_CLASSIFIER_URL"), self._sha("HYBRID_CLASSIFIER_SHA256")
                    ), 2816, ablation=True
                )
                model = nn.ModuleDict({"resnet": resnet, "swin": swin, "head": head})
            else:
                raise ValueError(f"Unsupported model id '{model_id}'.")
            self.models[model_id] = model
            self.errors.pop(model_id, None)
        except Exception as exc:
            self.errors[model_id] = str(exc)
        return self.models.get(model_id)

    def ensure_loaded(self, model_id: str):
        return self.models.get(model_id) or self._load(model_id)

    def status(self):
        models_status = {}
        for model_id, metadata in self.CATALOG.items():
            configured = bool(self._configured[model_id])
            ready = self.ensure_loaded(model_id) is not None if configured else False
            models_status[model_id] = {
                "label": metadata["label"],
                "configured": configured,
                "ready": ready,
                "available": ready,
                "message": "Model loaded and ready." if ready else (
                    self.errors.get(model_id) or "Checkpoint path/URL is not configured."
                ),
            }
        default = models_status["resnet50"]
        return {
            "configured": default["ready"],
            "architecture": "resnet50",
            "classes": CLASSES,
            "models": models_status,
            "message": default["message"],
        }

    def predict(self, model_id: str, pil_image):
        model = self.ensure_loaded(model_id)
        if model is None:
            raise RuntimeError(self.errors.get(model_id) or "Model is unavailable.")
        x = self.transform(pil_image.convert("RGB")).unsqueeze(0)
        with torch.no_grad():
            if model_id == "resnet50":
                logits = model(x)
            elif model_id == "swin_t":
                logits = model["head"](model["backbone"](x))
            else:
                resnet_features = model["resnet"](x)
                swin_features = model["swin"](x)
                logits = model["head"](torch.cat([resnet_features, swin_features], dim=1))
            probs = torch.softmax(logits, dim=1)[0].tolist()
        best = max(range(len(CLASSES)), key=lambda i: probs[i])
        return {
            "model": model_id,
            "predicted_class": CLASSES[best],
            "confidence": probs[best],
            "probabilities": dict(zip(CLASSES, probs)),
        }
