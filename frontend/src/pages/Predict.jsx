import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ImageUp,
  Loader2,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getModelStatus, predictImage } from "../api.js";

const ACCEPT = ["image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;
const NOT_CONFIGURED = "Model inference is not configured yet. Please configure a compatible trained checkpoint.";
const MODEL_OPTIONS = [
  { id: "resnet50", label: "ResNet50", available: true },
  { id: "swin_t", label: "Swin-T", available: false, reason: "Swin-T inference is not wired into the backend yet." },
  { id: "resnet50_swin_t_hybrid", label: "Hybrid (ResNet50 + Swin-T)", available: false, reason: "Hybrid inference is not wired into the backend yet." },
];

// Persisted prediction history in localStorage
const HISTORY_KEY = "bean_vision_prediction_history";
const MAX_HISTORY = 50;

function loadHistory() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors (private browser mode, etc.)
  }
}

function addToHistory(prediction) {
  const history = loadHistory();
  const entry = {
    id: Date.now().toString(),
    predicted_class: prediction.predicted_class,
    confidence: prediction.confidence,
    timestamp: new Date().toISOString(),
    model: prediction.model,
  };
  // Keep only most recent MAX_HISTORY entries
  const updated = [entry, ...history].filter(
    (e, idx, self) => self.findIndex((f) => f.id === e.id) === idx
  ).slice(0, MAX_HISTORY);
  saveHistory(updated);
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-brand/10 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-brand-950">{label}</p>
      <p className="text-xs text-sage">{Number(payload[0].value).toFixed(2)}%</p>
    </div>
  );
}

export default function Predict() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [model, setModel] = useState("resnet50");
  const [history, setHistory] = useState(loadHistory);
  const inputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const loadStatus = async (attempt = 0) => {
      try {
        const s = await getModelStatus();
        if (!cancelled) setStatus(s);
      } catch {
        // Retry once to tolerate Render free-tier cold starts before showing unreachable.
        if (!cancelled && attempt < 1) {
          setTimeout(() => loadStatus(attempt + 1), 3000);
          return;
        }
        if (!cancelled) setStatus({ configured: false, unreachable: true });
      }
    };
    loadStatus();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function choose(f) {
    setError("");
    setResult(null);
    if (!f) return;
    if (!ACCEPT.includes(f.type)) return setError("Unsupported file type. Please upload a JPEG or PNG image.");
    if (f.size > MAX_BYTES) return setError("File is too large. Maximum size is 5 MB.");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function run() {
    const selectedModel = MODEL_OPTIONS.find((option) => option.id === model);
    if (!selectedModel?.available) {
      setError(selectedModel?.reason || "This model is not available for prediction yet.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const prediction = await predictImage(file, model);
      setResult(prediction);
      addToHistory(prediction);
      setHistory(loadHistory());
    } catch (e) {
      setError(e.response?.data?.detail || "Prediction failed. The backend may be unreachable.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setPreview("");
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const chartData = result
    ? Object.entries(result.probabilities).map(([name, p]) => ({ name, percent: +(p * 100).toFixed(2) }))
    : [];

  const confidencePct = result ? result.confidence * 100 : 0;

  return (
    <div className="space-y-6">
      <section className="app-panel p-6 sm:p-8">
        <p className="app-kicker">AI Inference</p>
        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="app-title">Disease prediction</h1>
            <p className="app-subtitle">Upload a bean leaf image for model-based classification. Predictions appear only after a real model run.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill status={status} />
          </div>
        </div>
      </section>

      {status && !status.configured && (
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-950 sm:p-5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">Model unavailable</p>
            <p className="mt-1 text-sm leading-6 text-amber-900/85">
              {status.unreachable ? "The prediction backend could not be reached. Check VITE_API_BASE_URL." : NOT_CONFIGURED}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.02fr_.98fr]">
        <section className="app-panel p-6 sm:p-7">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="app-kicker">Input Image</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Upload leaf sample</h2>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <span className="w-fit rounded-full bg-mist px-3 py-1 text-xs font-medium text-sage">JPEG / PNG · 5 MB</span>
              <label className="flex flex-col gap-1.5 sm:items-end">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage">Model</span>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-xl border border-brand/10 bg-white px-3 py-2 text-sm font-medium text-brand-950 shadow-soft transition focus:border-brand/25 focus:outline-none focus:ring-2 focus:ring-lime/60 sm:w-[240px]"
                  aria-label="Select prediction model"
                >
                  {MODEL_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id} disabled={!option.available}>
                      {option.available ? option.label : `${option.label} — unavailable`}
                    </option>
                  ))}
                </select>
                <span className="max-w-[240px] text-[11px] leading-4 text-sage">
                  Swin-T and Hybrid remain disabled until their exact trained backbones and inference pipelines are connected to the API.
                </span>
              </label>
            </div>
          </div>

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
            className={`group relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-6 text-center transition duration-200 ${
              dragging ? "border-lime bg-lime/10" : "border-brand/15 bg-mist/20 hover:border-brand/30 hover:bg-mist/40"
            }`}
          >
            {preview ? (
              <>
                <img src={preview} alt="Selected bean leaf" className="max-h-[360px] w-full rounded-xl object-contain" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/55 to-transparent p-4">
                  <p className="text-xs font-medium text-white/90">{file?.name}</p>
                </div>
              </>
            ) : (
              <div className="max-w-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand-800 shadow-soft ring-1 ring-brand/10 transition group-hover:scale-[1.02]">
                  <ImageUp className="h-7 w-7" />
                </div>
                <p className="mt-5 text-base font-semibold text-brand-950">Drag and drop a bean leaf image</p>
                <p className="mt-2 text-sm leading-6 text-sage">Or click to browse from your device. Use a clear JPEG or PNG image for best results.</p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT.join(",")}
              className="hidden"
              onChange={(e) => choose(e.target.files[0])}
            />
          </div>

          {error && (
            <div className="mt-4 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={run} disabled={!file || loading || !status?.configured} className="app-btn-primary">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
              {loading ? "Analyzing image..." : "Run prediction"}
            </button>
            <button onClick={reset} className="app-btn-secondary">
              <RotateCcw className="h-4 w-4" /> Upload another image
            </button>
          </div>
        </section>

        <section className="app-panel p-6 sm:p-7">
          <div className="mb-5">
            <p className="app-kicker">Prediction Result</p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Model output</h2>
          </div>

          {!result && (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-brand/15 bg-mist/20 px-6 py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-sage shadow-soft ring-1 ring-brand/10">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-semibold text-brand-950">No prediction yet</p>
              <p className="mt-2 max-w-sm text-sm leading-6 text-sage">
                The predicted class, confidence score, and class probabilities will appear here after a real model run.
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-brand/10 bg-mist/30 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage">Predicted class</p>
                    <p className="mt-2 text-2xl font-extrabold tracking-tight text-brand-950">{result.predicted_class}</p>
                  </div>
                  <div className="rounded-xl bg-white px-4 py-3 shadow-soft ring-1 ring-brand/10">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage">Confidence</p>
                    <p className="mt-1 text-xl font-extrabold text-brand-950">{confidencePct.toFixed(2)}%</p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-sage">
                    <span>Confidence level</span>
                    <span>{confidencePct.toFixed(2)}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-brand/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-700 to-lime transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, confidencePct))}%` }} />
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-brand-950">Class probabilities</p>
                  <span className="text-xs text-sage">All classes</span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(16,43,37,0.08)" />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 12, fill: "#3D5E53" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
                      <Bar dataKey="percent" fill="#527C69" radius={[0, 8, 8, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
          {/* Prediction history section */}
          {history.length > 0 && (
            <div className="mt-6 pt-6 border-t border-brand/10">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <button
                  onClick={() => {
                    clearHistory();
                    setHistory([]);
                  }}
                  className="flex-1 rounded-md border-2 border-brand/20 bg-brand/5 px-4 py-2 text-sm font-medium text-brand-900 hover:bg-brand/20 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
                >
                  Clear History
                </button>
                <Link
                  to="/history"
                  className="flex-1 rounded-md border-2 border-brand/40 bg-brand/5 px-4 py-2 text-sm font-medium text-brand-900 hover:bg-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
                >
                  View History
                </Link>
              </div>
              <div className="mt-4 sm:mt-0 space-y-2 max-h-80 overflow-y-auto">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-3 rounded-md border border-brand/15 bg-brand/5 px-3 py-2 text-xs font-medium text-sage hover:bg-brand/10 transition-colors"
                  >
                    <span className="w-3 h-3 rounded-full bg-sage-light" />
                    <div>
                      <p className="font-medium text-brand-950">{entry.predicted_class}</p>
                      <p className="text-[10px] text-brand/60">{entry.timestamp.slice(11, 16)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  if (!status) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-brand/10 bg-white px-3 py-1.5 text-xs font-semibold text-sage">
        <span className="h-1.5 w-1.5 rounded-full bg-sage-light" /> Checking model status
      </span>
    );
  }
  if (status.configured) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" /> Model ready
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
      <AlertTriangle className="h-3.5 w-3.5" /> Model not configured
    </span>
  );
}
