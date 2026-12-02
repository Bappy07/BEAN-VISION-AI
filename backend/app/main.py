import io
import os
import sys

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

# Ensure auth package is importable
_backend_dir = os.path.dirname(os.path.abspath(__file__))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
if os.path.join(_backend_dir, "..") not in sys.path:
    sys.path.insert(0, os.path.join(_backend_dir, ".."))

from model_loader import CLASSES, ModelRegistry, NOT_CONFIGURED_MSG
from auth.auth import register_auth_routes, auth_middleware

MAX_BYTES = 5 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png"}

app = FastAPI(title="Bean Vision AI API", version="1.0.0")

# --- CORS ---
origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Auth middleware (register before other routes) ---
app.middleware("http")(auth_middleware())

# --- Register auth routes (register/login/logout/me) ---
register_auth_routes(app)

# --- Model Registry ---
MODEL_CATALOG = ModelRegistry.CATALOG
registry = ModelRegistry()

# --- API Routes ---


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/model/status")
def model_status():
    return registry.status()


@app.post("/api/predict")
async def predict(file: UploadFile = File(...), model: str = "resnet50"):
    requested_model = model.strip().lower()
    if requested_model not in MODEL_CATALOG:
        raise HTTPException(400, f"Unsupported model id '{requested_model}'.")
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(415, "Unsupported file type. Upload a JPEG or PNG image.")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is too large. Maximum size is 5 MB.")
    try:
        import io
        from PIL import Image
        Image.open(io.BytesIO(data)).verify()
        image = Image.open(io.BytesIO(data))
    except Exception:
        raise HTTPException(400, "Invalid or corrupted image file.")
    if registry.ensure_loaded(requested_model) is None:
        status = registry.status()["models"][requested_model]
        raise HTTPException(503, status["message"] or NOT_CONFIGURED_MSG)
    try:
        return registry.predict(requested_model, image)
    except Exception as exc:
        raise HTTPException(503, f"Model '{requested_model}' inference failed: {exc}") from exc