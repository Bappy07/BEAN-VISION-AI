import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  RefreshCcw,
  CheckCircle,
  X,
  FileText,
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import {
  CLASSES,
  RESEARCH_MODELS,
} from "../data.js";

export default function ModelComparison() {
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({
    type: "idle",
    message: "",
  });
  const [comparisonData, setComparisonData] = useState(null);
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

      if (detectedType === "csv") {
        const text = new TextDecoder().decode(contentBytes);
        const lines = text.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());

        // Try to parse as model comparison CSV
        const headerLower = headers.map((h) => h.toLowerCase());
        const hasModel = headerLower.some((h) => h.includes("model"));
        const hasAccuracy = headerLower.some((h) => h.includes("accuracy"));
        const hasF1 = headerLower.some((h) => h.includes("f1"));

        if (hasModel && hasAccuracy) {
          // Model comparison CSV
          const result = parseModelComparisonCSV(headers, lines);
          setComparisonData({
            file_type: "model_comparison",
            filename: file.name,
            subtypes: result.subtypes,
            models: result.models,
          });
        } else {
          // Generic CSV - show headers
          setComparisonData({
            file_type: "generic_csv",
            filename: file.name,
            headers,
            row_count: lines.length - 1,
            note: "CSV file detected - expecting model comparison data with model names and metrics",
          });
        }
      } else if (detectedType === "json") {
        try {
          const jsonData = JSON.parse(new TextDecoder().decode(contentBytes));
          // Try to detect model comparison structure
          if (jsonData.models && Array.isArray(jsonData.models)) {
            setComparisonData({
              file_type: "model_comparison",
              filename: file.name,
              subtypes: "json",
              models: jsonData.models,
            });
          } else if (jsonData.accuracy) {
            // Single model data
            setComparisonData({
              file_type: "single_model",
              filename: file.name,
              data: jsonData,
            });
          } else {
            setComparisonData({
              file_type: "json",
              filename: file.name,
              data: jsonData,
              note: "Uploaded JSON - expecting model comparison structure",
            });
          }
        } catch (e) {
          setComparisonData({
            file_type: "json_error",
            filename: file.name,
            error: "Invalid JSON format.",
          });
        }
      } else {
        setComparisonData({
          file_type: "unsupported",
          filename: file.name,
          note: `File type ${detectedType}. Supported: CSV (model comparisons), JSON (model arrays)`,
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
      setComparisonData({
        file_type: "error",
        filename: file.name,
        error: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseModelComparisonCSV = (
    headers,
    lines
  ) => {
    const subtypes = [];
    const models = [];

    // Column mapping
    const headerLower = headers.map((h) => h.toLowerCase());
    let modelIdx = null,
      accuracyIdx = null,
      f1Idx = null,
      precisionIdx = null,
      recallIdx = null;

    const keywordMap = {
      model: ["model", "model_name"],
      accuracy: ["accuracy", "acc"],
      f1_score: ["f1-score", "f1", "f1_score"],
      precision: ["precision", "p"],
      recall: ["recall", "r"],
    };

    for (const [key, variations] of Object.entries(keywordMap)) {
      for (let i = 0; i < headers.length; i++) {
        const hLower = headers[i].toLowerCase();
        if (variations.some((v) => hLower.includes(v))) {
          if (key === "model") modelIdx = i;
          if (key === "accuracy") accuracyIdx = i;
          if (key === "f1_score") f1Idx = i;
          if (key === "precision") precisionIdx = i;
          if (key === "recall") recallIdx = i;
        }
      }
    }

    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (modelIdx !== null && modelIdx < values.length) {
        const modelName = values[modelIdx];
        const modelData = {
          name: modelName,
        };

        if (accuracyIdx !== null && accuracyIdx < values.length) {
          modelData.accuracy = parseFloat(values[accuracyIdx] || "0");
        }
        if (f1Idx !== null && f1Idx < values.length) {
          modelData.f1_score = parseFloat(values[f1Idx] || "0");
        }
        if (precisionIdx !== null && precisionIdx < values.length) {
          modelData.precision = parseFloat(values[precisionIdx] || "0");
        }
        if (recallIdx !== null && recallIdx < values.length) {
          modelData.recall = parseFloat(values[recallIdx] || "0");
        }

        // Check if this model already exists (for duplicate handling)
        const existing = models.find((m) => m.name === modelName);
        if (existing) {
          // Merge metrics
          Object.assign(existing, modelData);
        } else {
          models.push(modelData);
        }
      }
    }

    // Determine subtypes based on what metrics are present
    if (models.some((m) => m.accuracy !== undefined)) subtypes.push("accuracy");
    if (models.some((m) => m.f1_score !== undefined)) subtypes.push("f1_score");
    if (models.some((m) => m.precision !== undefined)) subtypes.push("precision");
    if (models.some((m) => m.recall !== undefined)) subtypes.push("recall");

    return { subtypes, models };
  };

  const uploadToExperiment = async () => {
    if (!files.length || !comparisonData) return;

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
        setComparisonData(null);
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
            Model Comparison
          </h2>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-brand/20 bg-brand/5 rounded-2xl p-8 sm:p-10 mb-8 text-center cursor-pointer hover:border-brand/30 transition-colors">
          <div className="h-12 w-12 mx-auto mb-4 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-brand/40" />
          </div>
          <h3 className="text-lg font-medium text-brand-900 mb-2">
            Drag & drop model comparison files here
          </h3>
          <p className="text-sm text-brand/400">
            CSV or JSON files containing model performance metrics
          </p>
          <input
            type="file"
            multiple
            accept=".csv,.json"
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

        {/* Comparison Results */}
        {comparisonData && (
          <div className="bg-brand/50 rounded-2xl p-6 mb-8 border-t border-brand/10">
            <h4 className="text-font-medium text-brand-900 mb-4">
              Model Comparison: {comparisonData.filename}
            </h4>

            {comparisonData.file_type === "model_comparison" && comparisonData.models && comparisonData.models.length > 0 && (
              <div>
                <p className="text-sm text-brand/500 mb-4">
                  Models compared: {comparisonData.models.length}
                </p>

                {comparisonData.subtypes && comparisonData.subtypes.length > 0 && (
                  <p className="text-xs text-brand/400 mb-3">
                    Metrics: {comparisonData.subtypes.join(", ")}
                  </p>
                )}

                <ResponsiveContainer width="100%" height="300">
                  <BarChart data={comparisonData.models.map((m) => ({
                    name: m.name,
                    accuracy: m.accuracy !== undefined ? m.accuracy : null,
                    f1_score: m.f1_score !== undefined ? m.f1_score : null,
                    precision: m.precision !== undefined ? m.precision : null,
                    recall: m.recall !== undefined ? m.recall : null,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Legend dataKey="name" />
                    <Bar dataKey="accuracy" fill="#527C69" name="Accuracy" type="grouped" />
                    <Bar dataKey="f1_score" fill="#84CC16" name="F1-score" type="grouped" />
                    <Bar dataKey="precision" fill="#E74C3C" name="Precision" type="grouped" />
                    <Bar dataKey="recall" fill="#4A90E2" name="Recall" type="grouped" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              )}

              {comparisonData.models && comparisonData.models.length > 0 && (
                <table className="w-full rounded-lg mt-4">
                  <thead>
                    <tr>
                      <th className="text-left text-xs font-medium text-brand/600">
                        Model
                      </th>
                      {comparisonData.subtypes.includes("accuracy") && (
                        <th className="text-left text-xs font-medium text-brand/600">Accuracy</th>
                      )}
                      {comparisonData.subtypes.includes("f1_score") && (
                        <th className="text-left text-xs font-medium text-brand/600">F1-score</th>
                      )}
                      {comparisonData.subtypes.includes("precision") && (
                        <th className="text-left text-xs font-medium text-brand/600">Precision</th>
                      )}
                      {comparisonData.subtypes.includes("recall") && (
                        <th className="text-left text-xs font-medium text-brand/600">Recall</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonData.models.map(
                      (m, idx) => (
                        <tr key={idx} className="border-b hover:bg-brand/5">
                          <td className="font-medium text-brand/800">
                            {m.name}
                          </td>
                          {comparisonData.subtypes.includes("accuracy") && (
                            <td className="text-brand/60">
                              {m.accuracy !== undefined ? m.accuracy.toFixed(2) : "N/A"}
                            </td>
                          )}
                          {comparisonData.subtypes.includes("f1_score") && (
                            <td className="text-brand/60">
                              {m.f1_score !== undefined ? m.f1_score.toFixed(2) : "N/A"}
                            </td>
                          )}
                          {comparisonData.subtypes.includes("precision") && (
                            <td className="text-brand/60">
                              {m.precision !== undefined ? m.precision.toFixed(2) : "N/A"}
                            </td>
                          )}
                          {comparisonData.subtypes.includes("recall") && (
                            <td className="text-brand/60">
                              {m.recall !== undefined ? m.recall.toFixed(2) : "N/A"}
                            </td>
                          )}
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              )}

              {comparisonData.models && comparisonData.models.length <= 1 && (
                <p className="text-sm text-brand/400 mt-2">
                  Only one model detected. Upload multiple models for comparison.
                </p>
              )}

              {comparisonData.file_type === "error" && (
                <p className="text-sm text-red/400 mt-2">
                  {comparisonData.error}
                </p>
              )}

            {comparisonData.note && (
              <div className="mt-4 p-3 bg-brand/5 rounded-md text-sm text-brand/400">
                <p>{comparisonData.note}</p>
              </div>
            )}
          </div>
        )}

        {/* Upload Button */}
        {comparisonData && files.length > 0 && (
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
        {!files.length && !comparisonData && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No files selected</p>
            <p className="text-sm">
              Drag & drop CSV or JSON files containing model comparison data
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