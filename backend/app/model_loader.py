"""Loads a trained PyTorch checkpoint once at startup and runs inference.

No predictions are ever fabricated: if no compatible checkpoint is configured,
`ready` stays False and the API reports that inference is unavailable.
"""
import hashlib
import os
from pathlib import Path

import torch
import torch.nn as nn
import torchvision.transforms as T
from torchvision import models

CLASSES = ["Angular Leaf Spot", "Anthracnose", "Fresh Leaf", "Mosaic Virus", "Rust"]
IMG_SIZE = 224
# ASSUMPTION: ImageNet normalization. Verify against the preprocessing used in training.
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
NOT_CONFIGURED_MSG = "Model inference is not configured yet. Please configure a compatible trained checkpoint."
MIN_CHECKPOINT_BYTES = 1024 * 1024  # 1 MB; catches incomplete/HTML downloads.


class Predictor:
    def __init__(self):
        self.arch = os.getenv("MODEL_ARCH", "resnet50").lower()
        self.ckpt_path = os.getenv("MODEL_CHECKPOINT_PATH", "")
        self.download_url = os.getenv("MODEL_DOWNLOAD_URL", "").strip()
        self.checkpoint_sha256 = os.getenv("MODEL_CHECKPOINT_SHA256", "").strip().lower()
        self.model = None
        self.error = None
        self.transform = T.Compose([
            T.Resize((IMG_SIZE, IMG_SIZE)),
            T.ToTensor(),
            T.Normalize(MEAN, STD),
        ])
        self._load()

    def _build(self):
        if self.arch != "resnet50":
            raise ValueError(f"Architecture '{self.arch}' is not wired yet. Supported: resnet50.")
        net = models.resnet50(weights=None)
        net.fc = nn.Linear(net.fc.in_features, len(CLASSES))
        return net

    def _download_checkpoint(self, dest: str) -> None:
        if not self.download_url:
            raise FileNotFoundError(
                f"Checkpoint not found at '{dest}'. {NOT_CONFIGURED_MSG}"
            )
        try:
            import gdown  # type: ignore
        except Exception as exc:
            raise RuntimeError(
                "MODEL_DOWNLOAD_URL is configured, but gdown is not installed. "
                "Add gdown to requirements.txt and redeploy."
            ) from exc

        dest_path = Path(dest)
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = dest_path.with_name(dest_path.name + ".part")
        if tmp_path.exists():
            tmp_path.unlink()

        print(f"[model] Downloading checkpoint from configured URL to '{dest_path}'...")
        try:
            downloaded = gdown.download(
                self.download_url,
                str(tmp_path),
                quiet=False,
                fuzzy=True,
            )
        except Exception as exc:
            if tmp_path.exists():
                tmp_path.unlink()
            raise RuntimeError(f"Checkpoint download failed: {exc}") from exc

        if not downloaded or not tmp_path.exists():
            if tmp_path.exists():
                tmp_path.unlink()
            raise RuntimeError(
                "Checkpoint download failed: gdown did not produce an output file. "
                "Check that MODEL_DOWNLOAD_URL is a valid Google Drive share link or file ID."
            )

        size = tmp_path.stat().st_size
        if size < MIN_CHECKPOINT_BYTES:
            tmp_path.unlink()
            raise RuntimeError(
                f"Checkpoint download appears incomplete or invalid (only {size} bytes). "
                "Check MODEL_DOWNLOAD_URL and Google Drive sharing permissions."
            )

        with tmp_path.open("rb") as fh:
            head = fh.read(256).lstrip().lower()
        if head.startswith(b"<") or b"<html" in head or b"<!doctype" in head:
            tmp_path.unlink()
            raise RuntimeError(
                "Checkpoint download failed: received HTML instead of a model file. "
                "Check MODEL_DOWNLOAD_URL and ensure the Google Drive file is shared as 'Anyone with the link'."
            )

        if self.checkpoint_sha256:
            if len(self.checkpoint_sha256) != 64 or any(c not in "0123456789abcdef" for c in self.checkpoint_sha256):
                tmp_path.unlink()
                raise RuntimeError(
                    "MODEL_CHECKPOINT_SHA256 is invalid; expected a 64-character hexadecimal SHA256 value."
                )
            digest = hashlib.sha256()
            with tmp_path.open("rb") as fh:
                for chunk in iter(lambda: fh.read(1024 * 1024), b""):
                    digest.update(chunk)
            actual_sha256 = digest.hexdigest()
            if actual_sha256 != self.checkpoint_sha256:
                tmp_path.unlink()
                raise RuntimeError(
                    "Checkpoint SHA256 mismatch. "
                    f"Expected {self.checkpoint_sha256}, got {actual_sha256}. "
                    "The downloaded file was rejected."
                )
            print("[model] Checkpoint SHA256 verified.")

        tmp_path.replace(dest_path)
        print(f"[model] Checkpoint downloaded ({size} bytes) to '{dest_path}'.")

    def _load(self):
        if not self.ckpt_path:
            self.error = NOT_CONFIGURED_MSG
            return
        if not os.path.isfile(self.ckpt_path):
            try:
                self._download_checkpoint(self.ckpt_path)
            except Exception as exc:
                self.error = str(exc)
                return
        try:
            size = os.path.getsize(self.ckpt_path)
            if size < MIN_CHECKPOINT_BYTES:
                self.error = (
                    f"Checkpoint at '{self.ckpt_path}' is too small ({size} bytes) and may be incomplete."
                )
                return

            raw = torch.load(self.ckpt_path, map_location="cpu", weights_only=True)
            if not isinstance(raw, dict):
                self.error = "Checkpoint format is invalid: expected a dict checkpoint or state_dict."
                return

            if "architecture" in raw:
                ckpt_arch = str(raw["architecture"]).lower()
                if ckpt_arch != self.arch:
                    self.error = (
                        f"Checkpoint architecture '{raw['architecture']}' does not match "
                        f"configured architecture '{self.arch}'."
                    )
                    return

            if "class_names" in raw:
                ckpt_classes = list(raw["class_names"])
                if ckpt_classes != CLASSES:
                    self.error = (
                        "Checkpoint class_names do not match the expected class order. "
                        f"Expected {CLASSES}, got {ckpt_classes}."
                    )
                    return

            if "model_state_dict" in raw:
                state = raw["model_state_dict"]
            elif "state_dict" in raw:
                state = raw["state_dict"]
            else:
                state = raw

            if not isinstance(state, dict) or not state:
                self.error = "Checkpoint state_dict is missing or invalid."
                return

            net = self._build()
            net.load_state_dict(state)  # strict=True by default
            net.eval()
            self.model = net
        except Exception as exc:  # incompatible file, wrong architecture, etc.
            self.error = f"Checkpoint could not be loaded: {exc}"

    @property
    def ready(self):
        return self.model is not None

    def status(self):
        return {
            "configured": self.ready,
            "architecture": self.arch,
            "classes": CLASSES,
            "message": "Model loaded and ready." if self.ready else (self.error or NOT_CONFIGURED_MSG),
        }

    def predict(self, pil_image):
        x = self.transform(pil_image.convert("RGB")).unsqueeze(0)
        with torch.no_grad():
            probs = torch.softmax(self.model(x), dim=1)[0].tolist()
        best = max(range(len(CLASSES)), key=lambda i: probs[i])
        return {
            "predicted_class": CLASSES[best],
            "confidence": probs[best],
            "probabilities": dict(zip(CLASSES, probs)),
        }
