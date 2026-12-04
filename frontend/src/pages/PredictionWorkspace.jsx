import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  RefreshCcw,
  CheckCircle,
  X,
  Image,
  FileText,
  Upload,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  Bar,
} from "recharts";

export default function PredictionWorkspace() {
  const [files, setFiles] = useState([]);
  const [selectedModel, setSelectedModel] = useState("resnet50");
  const [imagePreview, setImagePreview] = useState(null);
  const [predictionResult, setPredictionResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ type: "idle", message: "" });
  const navigate = useNavigate();
  const ref = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => {
      const totalSize = prev.reduce(
        (sum, f) => sum + f.size,
        0
      ) + selectedFiles.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > 25 * 1024 * 1024) {
        setUploadStatus({
          type: "error",
          message: "Total file size exceeds 25MB limit.",
        });
        return prev;
      }
      if (selectedFiles.length > 1) {
        setUploadStatus({
          type: "error",
          message: "Please select only one image at a time.",
        });
        return prev;
      }
      return [...prev, ...selectedFiles];
    });
    e.target.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setUploadStatus({ type: "idle", message: "" });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setUploadStatus({ type: "idle", message: "" });
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    setFiles(prev => {
      const totalSize = prev.reduce(
        (sum, f) => sum + f.size,
        0
      ) + files.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > 25 * 1024 * 1024) {
        setUploadStatus({
          type: "error",
          message: "Total file size exceeds 25MB limit.",
        });
        return prev;
      }
      return [...prev, ...files];
    });

    if (files.length > 0) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result ?? null);
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const runPrediction = async () => {
    if (!files.length || !imagePreview) return;

    setIsLoading(true);
    setUploadStatus({ type: "uploading", message: "Running prediction..." });

    try {
      const file = files[0];
      const formData = new FormData();
      formData.append("file", file);

      const apiBase =
        import.meta.env.VITE_API_BASE_URL || "https://bean-vision-ai-api.onrender.com";
      const response = await fetch(
        `${apiBase}/api/predict?model=${encodeURIComponent(selectedModel)}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (response.ok) {
        setPredictionResult(result);
        setUploadStatus({
          type: "success",
          message: "Prediction completed successfully!",
        });
      } else {
        setUploadStatus({
          type: "error",
          message: result.detail || "Prediction failed.",
        });
      }
    } catch (error) {
      setUploadStatus({
        type: "error",
        message: error.message || "Prediction failed.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-950 p-6 sm:p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-brand-900">
            Prediction Workspace
          </h2>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="rounded-md border border-brand/20 bg-brand/5 px-4 py-2 text-sm font-medium text-brand-800 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
          >
            <option value="resnet50">ResNet50</option>
            <option value="swin_t">Swin-T</option>
            <option value="resnet50_swin_t_hybrid">Hybrid</option>
          </select>
        </div>

        {/* Image Preview */}
        {imagePreview && (
          <div className="mb-6 rounded-2xl overflow-hidden shadow-lg">
            <img
              src={imagePreview}
              alt="Uploaded image preview"
              className="w-full h-48 object-contain"
            />
            <div className="px-4 py-2 text-sm text-brand/500 text-center">
              Uploaded Image
            </div>
          </div>
        )}

        {/* Prediction Form */}
        {imagePreview && (
          <div>
            <h3 className="text-font-medium text-brand-900 mb-3">
              Run Prediction
            </h3>
            <p className="text-sm text-brand/400 mb-4">
              Select a model and click "Run Prediction" to perform inference.
            </p>
            <button
              onClick={runPrediction}
              className="w-full rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand/50 transition-colors"
              disabled={isLoading}
            >
              {isLoading ? "Predicting..." : "Run Prediction"}
            </button>
          </div>
        )}

        {/* Prediction Result */}
        {predictionResult && (
          <div className="mt-8 p-6 bg-brand-50 rounded-2xl border-t border-brand/10">
            <h3 className="text-font-medium text-brand-900 mb-4">
              Prediction Result
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-brand/500">Predicted Class</p>
                <p className="text-2xl font-bold text-brand-800">
                  {predictionResult.predicted_class}
                </p>
              </div>
              <div>
                <p className="text-sm text-brand/500">Confidence</p>
                <p className="text-2xl font-bold text-brand-800">
                  {predictionResult.confidence?.toFixed(4) || "N/A"}
                </p>
              </div>
            </div>

            {predictionResult.probabilities && (
              <div className="mt-4">
                <p className="text-sm text-brand/500 mb-2">Class Probabilities</p>
                <ResponsiveContainer width="100%" height="150">
                  <BarChart data={Object.entries(predictionResult.probabilities).map(
                    ([cls, prob]) => ({
                      name: cls,
                      value: prob,
                    })
                  )}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 8 }} />
                    <YAxis tick={{ fontSize: 8 }} />
                    <Legend />
                    <Bar dataKey="value" fill="#527C69" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {predictionResult.model && (
              <p className="text-sm text-brand/500 mt-2">
                Model: {predictionResult.model}
              </p>
            )}
          </div>
        )}

        {/* No image state */}
        {!files.length && !predictionResult && (
          <div className="mt-8 text-center text-brand/400">
            <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No image selected</p>
            <p className="text-sm">
              Drag & drop an image or browse to upload, then select a model
            </p>
          </div>
        )}

        {/* Upload Status */}
        {uploadStatus.type !== "idle" && (
          <div className={`mt-3 text-sm ${
            uploadStatus.type === "success"
              ? "text-brand-500"
              : "text-red-400"
          }`}>
            {uploadStatus.message}
          </div>
        )}
      </div>
    </div>
  );
}