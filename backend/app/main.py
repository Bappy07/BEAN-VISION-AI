import io
import os

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

from .model_loader import NOT_CONFIGURED_MSG, Predictor

MAX_BYTES = 5 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png"}

app = FastAPI(title="Bean Vision AI API", version="1.0.0")

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

MODEL_CATALOG = {
    "resnet50": {"label": "ResNet50", "available": True},
    "swin_t": {
        "label": "Swin-T",
        "available": False,
        "reason": "Swin-T checkpoint and exact inference pipeline are not wired into this backend.",
    },
    "resnet50_swin_t_hybrid": {
        "label": "Hybrid (ResNet50 + Swin-T)",
        "available": False,
        "reason": "Hybrid checkpoint and exact inference pipeline are not wired into this backend.",
    },
}

predictor = Predictor()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/model/status")
def model_status():
    return predictor.status()


@app.post("/api/predict")
async def predict(file: UploadFile = File(...), model: str = "resnet50"):
    requested_model = model.strip().lower()
    if requested_model not in MODEL_CATALOG:
        raise HTTPException(400, f"Unsupported model id '{requested_model}'.")
    if requested_model != predictor.arch:
        unavailable_reason = MODEL_CATALOG[requested_model].get("reason")
        raise HTTPException(
            503,
            unavailable_reason
            or f"Model '{requested_model}' is not configured on this backend yet. "
            f"Currently configured model: '{predictor.arch}'.",
        )
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(415, "Unsupported file type. Upload a JPEG or PNG image.")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is too large. Maximum size is 5 MB.")
    try:
        Image.open(io.BytesIO(data)).verify()
        image = Image.open(io.BytesIO(data))
    except Exception:
        raise HTTPException(400, "Invalid or corrupted image file.")
    if not predictor.ready:
        raise HTTPException(503, NOT_CONFIGURED_MSG)
    return predictor.predict(image)
