import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, UploadCloud } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getModelStatus, predictImage } from "../api.js";

const ACCEPT = ["image/jpeg", "image/png"];
const MAX_BYTES = 5 * 1024 * 1024;
const NOT_CONFIGURED = "Model inference is not configured yet. Please configure a compatible trained checkpoint.";

export default function Predict() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    getModelStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, unreachable: true }));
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
    setLoading(true);
    setError("");
    try {
      setResult(await predictImage(file));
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Disease Prediction</h1>
        <p className="mt-2 text-sage">Upload a bean leaf image (JPEG or PNG, up to 5 MB).</p>
      </div>

      {status && !status.configured && (
        <div className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{status.unreachable ? "The prediction backend could not be reached. Check VITE_API_BASE_URL." : NOT_CONFIGURED}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
            className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white p-6 text-center transition ${dragging ? "border-brand bg-lime/30" : "border-sage/40"}`}
          >
            {preview ? (
              <img src={preview} alt="Selected bean leaf" className="max-h-72 rounded-xl object-contain" />
            ) : (
              <>
                <UploadCloud className="mb-3 h-10 w-10 text-sage" />
                <p className="font-bold">Drag and drop an image here</p>
                <p className="text-sm text-sage">or click to browse</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT.join(",")}
              className="hidden"
              onChange={(e) => choose(e.target.files[0])}
            />
          </div>

          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={run}
              disabled={!file || loading || !status?.configured}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-bold text-white disabled:opacity-40"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Analyzing…" : "Run prediction"}
            </button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-full border border-brand/20 px-6 py-3 font-bold">
              <RotateCcw className="h-4 w-4" /> Upload another image
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          {!result && <p className="text-sage">The predicted class, confidence score, and class probabilities appear here after a real model run.</p>}
          {result && (
            <>
              <p className="text-sm text-sage">Predicted class</p>
              <p className="text-2xl font-extrabold">{result.predicted_class}</p>
              <p className="mt-2 text-sm text-sage">Confidence: <span className="font-bold text-brand">{(result.confidence * 100).toFixed(2)}%</span></p>
              <div className="mt-6 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} unit="%" />
                    <YAxis type="category" dataKey="name" width={130} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Bar dataKey="percent" fill="#527C69" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
