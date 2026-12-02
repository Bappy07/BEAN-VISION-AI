# Bean Vision AI

**AI-Based Bean Leaf Disease Classification and Research Platform**

Bean Vision AI is a full-stack academic research project that compares convolutional neural networks (CNNs) and Vision Transformers (ViTs) for classifying diseases in bean leaves. It combines a deep-learning inference API with a responsive research website that documents the dataset, evaluation results, and an interactive disease-prediction tool.

> **Thesis:** *A Comparative Theoretical Study of Vision Transformer and Convolutional Neural Network Models for Bean Leaf Disease Classification in Agriculture*

---

## Features

- **Interactive disease prediction** — upload a JPEG or PNG bean leaf image (up to 5 MB) and receive the predicted class, confidence score, and per-class probability chart.
- **Five disease categories** — Angular Leaf Spot, Anthracnose, Fresh Leaf, Mosaic Virus, and Rust.
- **Model status awareness** — the UI checks the API before predicting and clearly reports when no trained checkpoint is configured or the backend is unreachable.
- **Dataset explorer** — class distribution, original and group-aware train/validation/test splits, and preprocessing/duplicate-audit notes.
- **Performance dashboard** — current accuracy, precision, recall, and F1 results for ResNet50, Swin-T, and the ResNet50–Swin-T Hybrid.
- **Honest research reporting** — predictions are never fabricated; the API returns an explicit `503` when model inference is not configured.
- **Responsive, accessible UI** — React + Vite + Tailwind CSS with Recharts visualisations and Lucide icons.

---

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, React Router 6, Tailwind CSS 3, Recharts, Axios, Lucide React |
| **Backend** | Python 3, FastAPI, Uvicorn, PyTorch, Torchvision, Pillow, NumPy, scikit-learn |
| **Model** | ResNet50 (5-class classifier, 224 × 224 input, ImageNet normalisation) |
| **Tooling** | PostCSS, Autoprefixer, npm, Git |

---

## Project structure

```text
bean-vision-ai/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            # FastAPI app, CORS, upload validation, routes
│   │   └── model_loader.py    # Checkpoint loading and inference
│   ├── models/                # Place trained checkpoints here (.pt excluded from Git)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Predict.jsx
│   │   │   ├── Dataset.jsx
│   │   │   └── Performance.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── data.js
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Getting started

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- A trained ResNet50 checkpoint (optional for exploring the site; required for live predictions)

### 1. Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env        # Windows: copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

The API is available at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`.

**Backend environment variables** (`backend/.env`):

| Variable | Description | Example |
| --- | --- | --- |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `MODEL_ARCH` | Model architecture (currently `resnet50`) | `resnet50` |
| `MODEL_CHECKPOINT_PATH` | Path to a trained `.pt`/`.pth` checkpoint | `/tmp/resnet50_best.pth` |
| `MODEL_DOWNLOAD_URL` | Optional Google Drive share URL or file ID; if the checkpoint path is missing, the backend downloads it at startup | `https://drive.google.com/file/d/<FILE_ID>/view?usp=sharing` |
| `MODEL_CHECKPOINT_SHA256` | Optional SHA256 hex digest; if set, downloaded checkpoints are verified before atomic replacement | `<64-char-hex>` |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

**Frontend environment variable** (`frontend/.env`):

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend (no trailing slash) | `http://localhost:8000` |

### 3. Production build

```bash
cd frontend
npm run build               # output in frontend/dist
npm run preview
```

---

## API reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check — returns `{ "status": "ok" }` |
| `GET` | `/api/model/status` | Reports whether a checkpoint is loaded, the architecture, class names, and a status message |
| `POST` | `/api/predict` | Multipart upload (`file`) returning `predicted_class`, `confidence`, and `probabilities` |

### Prediction response

```json
{
  "predicted_class": "Rust",
  "confidence": 0.9823,
  "probabilities": {
    "Angular Leaf Spot": 0.0021,
    "Anthracnose": 0.0048,
    "Fresh Leaf": 0.0061,
    "Mosaic Virus": 0.0047,
    "Rust": 0.9823
  }
}
```

### Error responses

| Status | Meaning |
| --- | --- |
| `400` | Invalid or corrupted image |
| `413` | File exceeds the 5 MB limit |
| `415` | Unsupported file type (only JPEG and PNG are accepted) |
| `503` | No compatible trained checkpoint is configured |

---

## Model checkpoint

The repository does **not** include trained weights or datasets. To enable live predictions:

1. Save a 5-class ResNet50 `state_dict` — or a dictionary containing `model_state_dict` / `state_dict` — to `backend/models/resnet50.pt`.
2. Set `MODEL_CHECKPOINT_PATH=models/resnet50.pt` in `backend/.env`.
3. Start the API and check `GET /api/model/status`.

The class order in `backend/app/model_loader.py` is:

```text
Angular Leaf Spot, Anthracnose, Fresh Leaf, Mosaic Virus, Rust
```

Verify that this order matches your training labels, and confirm the preprocessing (224 × 224 resize and ImageNet mean/std normalisation) matches the training pipeline before relying on predictions.

---

## Dataset

- **Total images:** 3,180
- **Classes (5):** Angular Leaf Spot (635), Anthracnose (671), Fresh Leaf (620), Mosaic Virus (629), Rust (625)
- **Input size:** 224 × 224
- **Original split:** 2,226 train / 477 validation / 477 test
- **Group-aware split (prepared later):** 2,220 train / 483 validation / 477 test

All images were checked for exact duplicates using SHA-256 hashing; near-duplicates were analysed with perceptual hashing (pHash) and manual visual inspection.

---

## Results

Results from the current supplied research files:

| Model | Correct | Total | Accuracy | Precision | Recall | F1 | Test set |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ResNet50 | 474 | 477 | 99.37% | 99.38% | 99.39% | 99.38% | Group-aware (477) |
| Swin-T | 473 | 477 | 99.16% | 99.18% | 99.19% | 99.17% | Swin-T (477) |
| ResNet50–Swin-T Hybrid | 476 | 477 | 99.79% | 99.79% | 99.80% | 99.79% | Verified group-aware (477) |

> **Evaluation limitation:** The original experiments used the initial dataset split. A later dataset integrity audit identified group-level overlaps across the original training, validation, and test sets. Therefore, the reported results should not be interpreted as fully independent estimates of model generalisation. A group-aware split was subsequently prepared, but retraining and reevaluation using this split remain necessary future work.

---

## Technical source inventory and methodology

The authoritative implementation source for the Swin-T and Hybrid inference
configuration is:

```text
C:\Users\h\Downloads\Models.ipynb
```

Relevant notebook source:

- **Cell 18:** Combined Swin-T and ResNet50–Swin-T feature extraction,
  classifier training, and backbone checkpoint saving.
- **Cell 22:** Standalone Swin-T training with a `Linear(768, 5)` head.
- **Cell 23:** Standalone Swin-T checkpoint loading and inference preprocessing.
- **Cell 24:** ResNet50–Swin-T Hybrid training, classifier definition, and
  `hybrid_checkpoint.pth` saving.
- **Cell 27:** Separate feature-level ablation experiments, including the
  `Swin_T_Only` classifier used by the packaged ablation checkpoint.
- **Cell 29:** Research-report packaging and checkpoint inventory.

### Verified preprocessing

The dataset and inference paths convert every image to RGB, resize directly to
`224 × 224`, convert to a tensor, and normalize with ImageNet statistics:

```python
mean=[0.485, 0.456, 0.406]
std=[0.229, 0.224, 0.225]
```

No center crop is used. Cells 18, 22, 23, and 24 use this same basic
preprocessing for evaluation/testing and inference. Any training augmentation
must be attributed to its individual experiment; the verified Cell 18 and
Cell 24 pipelines describe frozen backbones and no augmentation.

### Verified labels and feature extraction

The class order in the notebook is:

```text
Angular Leaf Spot
Anthracnose
Fresh Leaf
Mosaic Virus
Rust
```

The verified Hybrid extraction path is:

```text
ResNet50 (IMAGENET1K_V2, fc=Identity) → 2048 features
Swin-T (IMAGENET1K_V1, head=Identity) → 768 features
concat([ResNet50 features, Swin-T features]) → 2816 features
```

The Hybrid classifier is exactly:

```python
nn.Sequential(
    nn.BatchNorm1d(2816),
    nn.Linear(2816, 512),
    nn.ReLU(),
    nn.Dropout(0.3),
    nn.Linear(512, 5),
)
```

### Verified Hybrid checkpoint inventory

The three files required by the verified Hybrid pipeline are:

```text
05_Model_Checkpoints/resnet50_backbone.pth
05_Model_Checkpoints/swin_t_backbone.pth
01_Hybrid_Training_and_Test_Results/hybrid_checkpoint.pth
```

The Hybrid checkpoint metadata confirms `feature_dim=2816`,
`resnet_feature_dim=2048`, `swin_feature_dim=768`, and the class order above.
The missing ResNet `fc.weight`/`fc.bias` and Swin `head.weight`/`head.bias`
keys are intentional because those classification heads were replaced with
`nn.Identity()` before the backbone checkpoints were saved.

### Swin-T checkpoint distinction

The packaged file:

```text
04_Ablation_Study/Swin_T_Only/best_checkpoint.pth
```

belongs to the separate Cell 27 ablation experiment. Its classifier is:

```text
BatchNorm1d(768) → Linear(768, 512) → ReLU → Dropout(0.3) → Linear(512, 5)
```

It is **not** the standalone Cell 18/22 Swin-T classifier, which is
`Linear(768, 5)`. The original Cell 18 standalone Swin-T classifier checkpoint
was not present in the inspected package. These experiments and their metrics
must not be treated as interchangeable or combined.

No missing Swin-T checkpoint, result, or metric is inferred from the available
files.

---

## Deployment

### Backend on Render

- **Root directory:** `backend`
- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
- **Environment variables:** `CORS_ORIGINS`, `MODEL_ARCH`, `MODEL_CHECKPOINT_PATH`, `MODEL_DOWNLOAD_URL` (optional), `MODEL_CHECKPOINT_SHA256` (optional)
- **Model file:** store the checkpoint on a Render Persistent Disk or in `/tmp` (downloaded at startup). Do not commit model binaries to GitHub.
- **Free tier note:** Render Free has 512 MB RAM; a ResNet50 checkpoint plus PyTorch CPU inference may be memory-constrained. Verify deployment and inference before relying on it.

### Frontend on Vercel

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL` (your Render API URL, no trailing slash)

---

## Security and repository hygiene

- `.env` files, virtual environments, `node_modules`, Python caches, build output, and trained model binaries are excluded through `.gitignore`.
- Only `.env.example` templates are committed; they contain no secrets.
- Do not commit API keys, passwords, tokens, or private datasets. Rotate any credential that is accidentally exposed.

---

## Academic context

This project is an academic research prototype. It is intended for study and demonstration, not as a substitute for professional agronomic diagnosis. Predictions depend on the quality and provenance of the trained checkpoint and should be validated before any real-world use.
