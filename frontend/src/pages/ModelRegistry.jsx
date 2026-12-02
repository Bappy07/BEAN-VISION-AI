import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  CheckCircle,
  X,
  FileText,
  ShieldCheck,
  AlertTriangle,
  Info,
} from "lucide-react";
import {
  CLASSES,
  RESEARCH_MODELS,
} from "../data.js";

export default function ModelRegistry() {
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({
    type: "idle",
    message: "",
  });
  const [modelStatus, setModelStatus] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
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
      return [...prev, ...selectedFiles];
    });
    e.target.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setUploadStatus({ type: "idle", message: "" });
  };

  const handleDrop = async (e) => {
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

    for (const file of files) {
      await processFile(file);
    }
  };

  const processFile = async (file) => {
    setIsAnalyzing(true);
    setUploadStatus({
      type: "uploading",
      message: `Analyzing ${file.name}...`,
    });

    try {
      const fileContent = await file.arrayBuffer();
      const contentBytes = new Uint8Array(fileContent);
      const detectedType = detectFileType(contentBytes, file.name);

      setFileType(detectedType);

      if (detectedType === "json") {
        try {
          const jsonData = JSON.parse(new TextDecoder().decode(contentBytes));
          // Build model status from uploaded data
          setModelStatus({
            file_type: "model_registry_json",
            filename: file.name,
            models: buildModelStatusFromJSON(jsonData),
          });
        } catch (e) {
          setModelStatus({
            file_type: "json_error",
            filename: file.name,
            error: "Invalid JSON format.",
          });
        }
      } else if (detectedType === "csv") {
        // CSV with model information
        const text = new TextDecoder().decode(contentBytes);
        const lines = text.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());

        setModelStatus({
          file_type: "model_registry_csv",
          filename: file.name,
          headers,
          row_count: lines.length - 1,
          note: "CSV file detected - analyzing model metadata",
        });
      } else {
        setModelStatus({
          file_type: "unsupported",
          filename: file.name,
          note: `File type ${detectedType}. Supported: JSON with model metadata, CSV with model info`,
        });
      }

      setUploadStatus({
        type: "success",
        message: `Successfully analyzed ${file.name}`,
      });
    } catch (error) {
      console.error("File analysis error:", error);
      setUploadStatus({
        type: "error",
        message: error.message || "Failed to analyze file.",
      });
      setModelStatus({
        file_type: "error",
        filename: file.name,
        error: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const buildModelStatusFromJSON = (jsonData) => {
    const models = [];

    // Try to extract model info from various JSON structures
    if (jsonData.models && Array.isArray(jsonData.models)) {
      jsonData.models.forEach((m) => {
        models.push({
          name: m.name || m.model_name || "Unknown",
          architecture: m.architecture || "Unknown",
          checkpoint_status: m.checkpoint_status || "Unknown",
          class_mapping: m.class_mapping || CLASSES,
          input_size: m.input_size || 224,
          availability: m.availability || "research_only",
          notes: m.notes || "",
        });
      });
    } else if (jsonData.model) {
      // Single model
      setModelStatus({
        file_type: "model_registry_json",
        filename: file.name,
        models: [
          {
            name: jsonData.model.name || "Unknown",
            architecture: jsonData.model.architecture || "Unknown",
            checkpoint_status: jsonData.model.checkpoint_status || "Unknown",
            class_mapping: jsonData.model.class_mapping || CLASSES,
            input_size: jsonData.model.input_size || 224,
            availability: jsonData.model.availability || "research_only",
            notes: jsonData.model.notes || "",
          },
        ],
      });
    } else {
      // Generic - show available keys
      const keys = Object.keys(jsonData);
      setModelStatus({
        file_type: "model_registry_json",
        filename: file.name,
        note: `JSON contains keys: ${keys.join(", ")}. Expected structure: { models: [...] }`,
      });
    }

    return models;
  };

  const uploadToExperiment = async () => {
    if (!files.length || !modelStatus) return;

    setUploadStatus({
      type: "uploading",
      message: "Uploading to experiment...",
    });

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const response = await fetch("/api/experiments", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        setUploadStatus({
          type: "success",
          message: "Files uploaded to experiment successfully!",
        });
        setFiles([]);
        setModelStatus(null);
        navigate("/my-experiments");
      } else {
        const errorData = await response.json();
        setUploadStatus({
          type: "error",
          message: errorData.detail || "Upload failed.",
        });
      }
    } catch (error) {
      setUploadStatus({
        type: "error",
        message: error.message || "Upload failed.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-brand-950 p-6 sm:p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-brand-900">
            Model Registry
          </h2>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-brand/20 bg-brand/5 rounded-2xl p-8 sm:p-10 mb-8 text-center cursor-pointer hover:border-brand/30 transition-colors">
          <div className="h-12 w-12 mx-auto mb-4 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-brand/40" />
          </div>
          <h3 className="text-lg font-medium text-brand-900 mb-2">
            Drag & drop model metadata files here
          </h3>
          <p className="text-sm text-brand/400">
            JSON or CSV files containing model configuration and status
          </p>
          <input
            type="file"
            multiple
            accept=".json,.csv"
            onChange={handleFileSelect}
            className="hidden"
          />
          <p className="text-sm text-brand/500 mt-2">
            <span onClick={() => ref.current?.click()}>or browse files</span>
          </p>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mb-6">
            <h4 className="text-font-medium text-brand-900 mb-3">
              Selected Files ({files.length})
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {files.map((file, index) => (
                <div key={index} className="rounded-md border border-brand/15 bg-brand/5 p-3 text-xs text-brand/40">
                  <span className="font-medium text-brand-800">{file.name}</span>
                  <span className="ml-auto">
                    {formatFileSize(file.size)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Model Status Results */}
        {modelStatus && (
          <div className="bg-brand/50 rounded-2xl p-6 mb-8 border-t border-brand/10">
            <h4 className="text-font-medium text-brand-900 mb-4">
              Model Registry: {modelStatus.filename}
            </h4>

            {modelStatus.file_type === "model_registry_json" && modelStatus.models && modelStatus.models.length > 0 && (
              <div>
                <p className="text-sm text-brand/500 mb-4">
                  Models detected: {modelStatus.models.length}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  {modelStatus.models.map((m, idx) => (
                    <div key={idx} className="rounded-md border border-brand/15 bg-brand/5 p-4">
                      <h5 className="text-font-small text-brand/800 mb-2">
                        {m.name}
                      </h5>
                      <p className="text-xs text-brand/400">
                        Architecture: {m.architecture}
                      </p>
                      <p className="text-xs text-brand/400">
                        Availability: {m.availability}
                      </p>
                      <p className="text-xs text-brand/400">
                        Input Size: {m.input_size}
                      </p>
                      {m.checkpoint_status && (
                        <p className="text-xs text-brand/400 mt-1">
                          Checkpoint: {m.checkpoint_status}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {modelStatus.file_type === "model_registry_csv" && (
              <div>
                <p className="text-sm text-brand/500 mb-2">
                  Headers: {modelStatus.headers?.join(", ") || "None"}
                </p>
                <p className="text-sm text-brand/500">
                  Rows: {modelStatus.row_count || 0}
                </p>
                <p className="text-xs text-brand/400">
                  Upload to experiment for full model metadata analysis.
                </p>
              </div>
            )}

            {modelStatus.file_type === "error" && (
              <div className="mt-4 p-4 rounded-md bg-red/50 border-red/20">
                <p className="text-red/400 text-sm">{modelStatus.error}</p>
              </div>
            )}

            {modelStatus.note && (
              <div className="mt-4 p-3 bg-brand/5 rounded-md text-sm text-brand/400">
                <p>{modelStatus.note}</p>
              </div>
            )}
          </div>
        )}

        {/* Upload Button */}
        {modelStatus && files.length > 0 && (
          <div className="mt-8">
            <button
              onClick={uploadToExperiment}
              className="w-full rounded-xl bg-brand/600 px-6 py-3 text-sm font-medium text-white hover:bg-brand/500 focus:outline-none focus:ring-2 focus:ring-brand/50 transition-colors"
            >
              Upload to Experiment
            </button>
            <p className="text-center text-xs text-brand/400 mt-2">
              Files will be saved to a new experiment and available in My Experiments
            </p>
          </div>
        )}

        {/* No files state */}
        {!files.length && !modelStatus && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No files selected</p>
            <p className="text-sm">
              Drag & drop JSON or CSV files containing model metadata
            </p>
          </div>
        )}
      </div>
    </div>
  );

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}