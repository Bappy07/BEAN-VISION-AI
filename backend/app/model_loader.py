"""Loads a trained PyTorch checkpoint once at startup and runs inference.

No predictions are ever fabricated: if no compatible checkpoint is configured,
`ready` stays False and the API reports that inference is unavailable.
"""
import os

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


class Predictor:
    def __init__(self):
        self.arch = os.getenv("MODEL_ARCH", "resnet50").lower()
        self.ckpt_path = os.getenv("MODEL_CHECKPOINT_PATH", "")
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

    def _load(self):
        if not self.ckpt_path:
            self.error = NOT_CONFIGURED_MSG
            return
        if not os.path.isfile(self.ckpt_path):
            self.error = f"Checkpoint not found at '{self.ckpt_path}'. {NOT_CONFIGURED_MSG}"
            return
        try:
            state = torch.load(self.ckpt_path, map_location="cpu", weights_only=True)
            if isinstance(state, dict) and "model_state_dict" in state:
                state = state["model_state_dict"]
            elif isinstance(state, dict) and "state_dict" in state:
                state = state["state_dict"]
            net = self._build()
            net.load_state_dict(state)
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
