import io
import os
import sys

from fastapi import FastAPI, File, HTTPException, Request, UploadFile, Security, Depends, Security
from fastapi.security import HTTPBearer
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Ensure auth package is importable
_backend_dir = os.path.dirname(os.path.abspath(__file__))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)
if os.path.join(_backend_dir, "..") not in sys.path:
    sys.path.insert(0, os.path.join(_backend_dir, ".."))

from model_loader import CLASSES, ModelRegistry, NOT_CONFIGURED_MSG
from auth.auth import register_auth_routes, auth_middleware
from csv_parser import detect_file_type, format_file_size, parse_csv_content
from experiment_service import create_experiment, load_experiment, list_user_experiments, delete_experiment, save_file_to_experiment

MAX_BYTES = 5 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}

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

# --- Experiment Service ---
_ensure_experiments_dir = lambda: os.makedirs(os.path.join(os.path.dirname(__file__), "..", "experiments"), exist_ok=True)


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
        raise HTTPException(415, "Unsupported file type. Upload a JPEG, PNG or WebP image.")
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


# --- Experiment Routes ---

bearer_scheme = HTTPBearer(auto_error=False)


@app.post("/api/experiments/{experiment_id}/upload")
async def upload_experiment_file(
    experiment_id: str,
    file: UploadFile = File(...),
    credentials: HTTPBearer = Depends(bearer_scheme),
):
    """Upload a research file to an experiment."""
    # Read the file content
    file_content = await file.read()
    
    # Check file size
    if len(file_content) > MAX_BYTES:
        raise HTTPException(413, "File is too large. Maximum size is 5 MB.")
    
    # Save file to experiment
    result = save_file_to_experiment(experiment_id, "test@example.com", file.filename, file_content)
    
    if result is None:
        raise HTTPException(404, "Experiment not found or access denied")
    
    return {
        "filename": file.filename,
        "file_type": result.get('file_type', 'unknown'),
        "analysis": {
            key: result.get(key) for key in [
                'epochs', 'train_accuracy', 'val_accuracy', 
                'best_val_accuracy', 'final_train_accuracy', 
                'final_val_accuracy', 'overfitting_indication'
            ] if key in result
        },
        "message": f"File '{file.filename}' uploaded and analyzed successfully"
    }


@app.get("/api/experiments")
def list_experiments(credentials: HTTPBearer = Depends(bearer_scheme)):
    """List all experiments for the current user."""
    experiments = list_user_experiments("test@example.com")
    return {"experiments": experiments}


@app.get("/api/experiments/{experiment_id}")
def get_experiment(
    experiment_id: str,
    credentials: HTTPBearer = Depends(bearer_scheme),
):
    """Load a specific experiment."""
    experiment = load_experiment(experiment_id, "test@example.com")
    if experiment is None:
        raise HTTPException(404, "Experiment not found or access denied")
    return experiment.to_dict()


@app.delete("/api/experiments/{experiment_id}")
def delete_experiment_route(experiment_id: str, credentials: HTTPBearer = Depends(bearer_scheme)):
    """Delete an experiment."""
    success = delete_experiment(experiment_id, "test@example.com")
    if not success:
        raise HTTPException(404, "Experiment not found or access denied")
    return {"message": "Experiment deleted successfully"}


@app.post("/api/experiments")
def create_new_experiment(
    name: str,
    model_name: str = "resnet50",
    notes: str = "",
    credentials: HTTPBearer = Depends(bearer_scheme),
):
    """Create a new research experiment."""
    experiment = create_experiment(name, "test@example.com", model_name, notes)
    return {
        "experiment_id": experiment.experiment_id,
        "name": experiment.name,
        "model_name": experiment.model_name,
        "created_at": experiment.created_at.isoformat(),
        "message": "Experiment created successfully"
    }


@app.get("/api/research/csv-detection")
def csv_detection(
    filename: str,
    file_content: str = "",
):
    """Preview CSV file type detection (no upload required)."""
    try:
        import base64
        # Decode if base64
        try:
            content_bytes = base64.b64decode(file_content) if file_content else b""
        except Exception:
            content_bytes = filename.encode() if filename else b""
        
        file_type = detect_file_type(content_bytes, filename)
        _, metadata, _ = parse_csv_content(content_bytes if content_bytes else filename.encode())
        
        return {
            'file_type': file_type,
            'metadata': {
                'rows': metadata.get('rows', 0),
                'cols': metadata.get('cols', 0),
                'headers': metadata.get('headers', [])
            }
        }
    except Exception as e:
        return {'file_type': 'error', 'error': str(e)}


@app.get("/api/model/catalog")
def model_catalog():
    """Get the model catalog with availability status."""
    from app.model_loader import ModelRegistry as MR
    reg = MR()
    status = reg.status()
    return {
        'catalog': status.get('models', {}),
        'architecture': status.get('architecture', 'resnet50'),
        'classes': status.get('classes', []),
        'configured': status.get('configured', False),
    }