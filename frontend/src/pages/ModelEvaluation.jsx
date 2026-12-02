import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  RefreshCcw,
  CheckCircle,
  X,
  FileText,
  Image,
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
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  CLASSES,
  CLASS_COUNTS,
  TOTAL_IMAGES,
  ORIGINAL_SPLIT,
  GROUP_AWARE_SPLIT,
} from "../data.js";

export default function ModelEvaluation() {
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({ type: "idle", message: "" });
  const [evaluationData, setEvaluationData] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [fileType, setFileType] = useState("");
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
    setUploadStatus({ type: "uploading", message: `Analyzing ${file.name}...` });

    try {
      const fileContent = await file.arrayBuffer();
      const contentBytes = new Uint8Array(fileContent);
      const detectedType = detectFileType(contentBytes, file.name);

      setFileType(detectedType);

      if (detectedType === "csv") {
        const text = new TextDecoder().decode(contentBytes);
        const lines = text.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());

        // Try to parse as classification report
        const headerLower = headers.map((h) => h.toLowerCase());
        const hasPrecision = headerLower.some((h) => h.includes("precision"));
        const hasRecall = headerLower.some((h) => h.includes("recall"));
        const hasF1 = headerLower.some((h) => h.includes("f1"));
        const hasSupport = headerLower.some((h) => h.includes("support"));
        const hasAccuracy = headerLower.some((h) => h.includes("accuracy"));

        if (hasPrecision && hasRecall && hasF1) {
          // Classification report CSV
          const result = parseClassificationReportCSV(headers, lines);
          setEvaluationData({
            file_type: "classification_report",
            filename: file.name,
            subtype: "csv_report",
            overall_accuracy: result.overall_accuracy,
            macro_avg: result.macro_avg,
            weighted_avg: result.weighted_avg,
            per_class: result.per_class,
          });
        } else if (hasSupport && !hasPrecision) {
          // Class counts or submission file
          setEvaluationData({
            file_type: "class_counts",
            filename: file.name,
            class_data: parseClassCountsCSV(headers, lines),
          });
        } else {
          // Generic CSV - show headers and data preview
          setEvaluationData({
            file_type: "generic_csv",
            filename: file.name,
            headers,
            row_count: lines.length - 1,
            content_preview: text.split("\n").slice(0, 5).join("\n"),
          });
        }

      } else if (detectedType === "json") {
        try {
          const jsonData = JSON.parse(new TextDecoder().decode(contentBytes));
          // Try to detect type
          if (jsonData.per_class) {
            setEvaluationData({
              file_type: "classification_report",
              filename: file.name,
              subtype: "json_report",
              overall_accuracy: jsonData.overall_accuracy,
              macro_avg: jsonData.macro_avg,
              weighted_avg: jsonData.weighted_avg,
              per_class: jsonData.per_class,
            });
          } else if (jsonData.confusion_matrix) {
            setEvaluationData({
              file_type: "confusion_matrix",
              filename: file.name,
              subtype: "json_matrix",
              matrix_data: jsonData.confusion_matrix,
            });
          } else {
            setEvaluationData({
              file_type: "json",
              filename: file.name,
              data: jsonData,
              note: "Uploaded JSON file - analyzing structure",
            });
          }
        } catch (e) {
          setEvaluationData({
            file_type: "json_error",
            filename: file.name,
            error: "Invalid JSON format.",
          });
        }
      } else if (detectedType === "confusion_matrix") {
        // TXT confusion matrix - provide basic info
        setEvaluationData({
          file_type: "confusion_matrix",
          filename: file.name,
          subtype: "txt_matrix",
          note: "TXT confusion matrix detected. Upload to experiment for full analysis.",
        });
      } else {
        setEvaluationData({
          file_type: "unsupported",
          filename: file.name,
          note: `File type ${detectedType} selected. Supported: CSV (classification reports), JSON (reports, matrices), TXT`,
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
      setEvaluationData({
        file_type: "error",
        filename: file.name,
        error: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseClassificationReportCSV = (
    headers,
    lines
  ) => {
    const result = {
      overall_accuracy: null,
      macro_avg: { precision: null, recall: null, f1_score: null },
      weighted_avg: { precision: null, recall: null, f1_score: null },
      per_class: [],
    };

    // Column mapping
    const headerLower = headers.map((h) => h.toLowerCase());
    let classIdx = null,
      precisionIdx = null,
      recallIdx = null,
      f1Idx = null,
      supportIdx = null,
      accuracyIdx = null;

    const keywordMap = {
      class: ["class", "label"],
      precision: ["precision", "p"],
      recall: ["recall", "r"],
      f1_score: ["f1-score", "f1", "f1_score"],
      support: ["support", "n"],
      accuracy: ["accuracy", "acc"],
    };

    for (const [key, variations] of Object.entries(keywordMap)) {
      for (let i = 0; i < headers.length; i++) {
        const hLower = headers[i].toLowerCase();
        if (variations.some((v) => hLower.includes(v))) {
          if (key === "class") classIdx = i;
          if (key === "precision") precisionIdx = i;
          if (key === "recall") recallIdx = i;
          if (key === "f1_score") f1Idx = i;
          if (key === "support") supportIdx = i;
          if (key === "accuracy") accuracyIdx = i;
        }
      }
    }

    // Parse per-class data
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (classIdx !== null && classIdx < values.length) {
        const className = values[classIdx];
        const precision = parseFloat(values[precisionIdx] || "0");
        const recall = parseFloat(values[recallIdx] || "0");
        const f1 = parseFloat(values[f1Idx] || "0");
        const support = parseInt(values[supportIdx] || "0", 10);

        result.per_class.push({
          class: className,
          precision,
          recall,
          f1_score: f1,
          support,
        });
      }
    }

    // Calculate macro averages
    if (result.per_class.length > 0) {
      const classesWithData = result.per_class.filter(
        (c) =>
          c.precision !== null && c.recall !== null && c.f1_score !== null
      );
      if (classesWithData.length > 0) {
        const n = classesWithData.length;
        result.macro_avg = {
          precision: classesWithData.reduce(
            (sum, c) => sum + c.precision,
            0
          ) / n,
          recall: classesWithData.reduce(
            (sum, c) => sum + c.recall,
            0
          ) / n,
          f1_score: classesWithData.reduce(
            (sum, c) => sum + c.f1_score,
            0
          ) / n,
        };

        // Weighted average by support
        const totalSupport = classesWithData.reduce(
          (sum, c) => sum + c.support,
          0
        );
        if (totalSupport > 0) {
          result.weighted_avg = {
            precision: classesWithData.reduce(
              (sum, c) =>
                sum + c.precision * c.support,
              0
            ) / totalSupport,
            recall: classesWithData.reduce(
              (sum, c) => sum + c.recall * c.support,
              0
            ) / totalSupport,
            f1_score: classesWithData.reduce(
              (sum, c) =>
                sum + c.f1_score * c.support,
              0
            ) / totalSupport,
          };
        }
      }
    }

    // Check for overall accuracy
    if (accuracyIdx !== null && lines[1]) {
      const val = parseFloat(lines[1].split(",")[accuracyIdx] || "0");
      if (!isNaN(val)) {
        result.overall_accuracy = val;
      }
    }

    return result;
  };

  const parseClassCountsCSV = (
    headers,
    lines
  ) => {
    const classData = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (values.length >= 2) {
        classData.push({
          class: values[0],
          count: parseInt(values[1] || "0", 10),
        });
      }
    }
    return classData;
  };

  const uploadToExperiment = async () => {
    if (!files.length || !evaluationData) return;

    setUploadStatus({ type: "uploading", message: "Uploading to experiment..." });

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
        setEvaluationData(null);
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
            Model Evaluation
          </h2>
          <button
            onClick={() => ref.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border-2 border-brand/40 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
            aria-label="Upload evaluation files"
          >
            <X className="h-4 w-4" /> Upload Files
          </button>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-brand/20 bg-brand/5 rounded-2xl p-8 sm:p-10 mb-8 text-center cursor-pointer hover:border-brand/30 transition-colors">
          <div className="h-12 w-12 mx-auto mb-4 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-brand/40" />
          </div>
          <h3 className="text-lg font-medium text-brand-900 mb-2">
            Drag & drop evaluation files here
          </h3>
          <p className="text-sm text-brand/400">
            CSV, JSON, or TXT classification reports and confusion matrices
          </p>
          <input
            type="file"
            ref={ref}
            multiple
            accept=".csv,.json,.txt"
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

        {/* Evaluation Results */}
        {evaluationData && (
          <div className="bg-brand-50 rounded-2xl p-6 mb-8 border-t border-brand/10">
            <h4 className="text-font-medium text-brand-900 mb-4">
              Evaluation: {evaluationData.filename}
            </h4>

            {evaluationData.file_type === "classification_report" && (
              <div>
                {evaluationData.subtype === "csv_report" && (
                  <p className="text-sm text-brand/500 mb-2">
                    File Type: Classification Report (CSV)
                  </p>
                )}
                {evaluationData.subtype === "json_report" && (
                  <p className="text-sm text-brand/500 mb-2">
                    File Type: Classification Report (JSON)
                  </p>
                )}

                {evaluationData.overall_accuracy !== null && (
                  <p className="text-font-medium text-brand-800 mb-3">
                    Overall Accuracy:{" "}
                    {evaluationData.overall_accuracy.toFixed(2)}%
                  </p>
                )}

                {evaluationData.macro_avg && (
                  <div className="mb-4">
                    <p className="text-font-small text-brand-700 mb-2">
                      Macro Averages
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-xs font-medium text-brand-400">Precision</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.macro_avg.precision !== null
                            ? `${evaluationData.macro_avg.precision.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-brand-400">Recall</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.macro_avg.recall !== null
                            ? `${evaluationData.macro_avg.recall.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-brand-400">F1-score</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.macro_avg.f1_score !== null
                            ? `${evaluationData.macro_avg.f1_score.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {evaluationData.weighted_avg && (
                  <div>
                    <p className="text-font-small text-brand-700 mb-2">
                      Weighted Averages
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="text-xs font-medium text-brand-400">Precision</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.weighted_avg.precision !== null
                            ? `${evaluationData.weighted_avg.precision.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-brand-400">Recall</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.weighted_avg.recall !== null
                            ? `${evaluationData.weighted_avg.recall.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-brand-400">F1-score</p>
                        <p className="text-2xl font-bold text-brand-800">
                          {evaluationData.weighted_avg.f1_score !== null
                            ? `${evaluationData.weighted_avg.f1_score.toFixed(2)}`
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {evaluationData.per_class && evaluationData.per_class.length > 0 && (
                  <div className="mt-4">
                    <p className="text-font-small text-brand-700 mb-2">
                      Per-Class Performance
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full rounded-lg">
                        <thead>
                          <tr>
                            <th className="text-left text-xs font-medium text-brand-600">
                              Class
                            </th>
                            <th className="text-left text-xs font-medium text-brand-600">
                              Precision
                            </th>
                            <th className="text-left text-xs font-medium text-brand-600">
                              Recall
                            </th>
                            <th className="text-left text-xs font-medium text-brand-600">
                              F1-score
                            </th>
                            <th className="text-left text-xs font-medium text-brand-600">
                              Support
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {evaluationData.per_class.map(
                            (c, idx) => (
                              <tr key={idx} className="border-b hover:bg-brand/5">
                                <td className="font-medium text-brand-800">
                                  {c.class}
                                </td>
                                <td className="text-brand/60">
                                  {c.precision !== null ? `${c.precision.toFixed(2)}` : "N/A"}
                                </td>
                                <td className="text-brand/60">
                                  {c.recall !== null ? `${c.recall.toFixed(2)}` : "N/A"}
                                </td>
                                <td className="text-brand/60">
                                  {c.f1_score !== null ? `${c.f1_score.toFixed(2)}` : "N/A"}
                                </td>
                                <td className="text-brand/400">
                                  {c.support}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {evaluationData.per_class && evaluationData.per_class.length > 0 && (
                  <div className="mt-4">
                    <p className="text-font-small text-brand-700 mb-2">
                      Per-Class F1-score Bar Chart
                    </p>
                    <ResponsiveContainer width="100%" height="200">
                      <PieChart>
                        <Pie
                          dataKey="value"
                          data={evaluationData.per_class.map((c) => ({
                            name: c.class,
                            value: c.f1_score || 0,
                          }))}
                          label={({ payload, value }) => `${payload?.name}: ${Number(value).toFixed(1)}`}
                        >
                          {evaluationData.per_class.map((c, i) => (
                            <Cell
                              key={c.class}
                              fill={["#527C69", "#84CC16", "#E74C3C", "#FDB813", "#4A90E2"][i % 5]}
                            />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {evaluationData.file_type === "class_counts" && (
              <div>
                <p className="text-sm text-brand/500 mb-2">
                  Class Distribution
                </p>
                <ResponsiveContainer width="100%" height="200">
                  <BarChart data={evaluationData.class_data.map((c) => ({
                    name: c.class,
                    value: c.count,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Legend />
                    <Bar dataKey="value" fill="#527C69" />
                  </BarChart>
                </ResponsiveContainer>
                <p className="text-xs text-brand/400 mt-2">
                  {evaluationData.class_data.length} classes
                </p>
              </div>
            )}

            {evaluationData.file_type === "generic_csv" && (
              <div>
                <p className="text-sm text-brand/500 mb-2">
                  Headers: {evaluationData.headers?.join(", ") || "None"}
                </p>
                <p className="text-xs text-brand/400 line-clamp-3">
                  {evaluationData.content_preview}
                </p>
                <p className="text-xs text-brand/400">
                  Upload to experiment for full analysis, or use manual column mapping.
                </p>
              </div>
            )}

            {evaluationData.file_type === "error" && (
              <div className="mt-4 p-4 rounded-md bg-red-500/10 border-red-500/20">
                <p className="text-red-400 text-sm">{evaluationData.error}</p>
              </div>
            )}

            {evaluationData.note && (
              <div className="mt-4 p-3 bg-brand/5 rounded-md text-sm text-brand/400">
                <p>{evaluationData.note}</p>
              </div>
            )}
          </div>
        )}

        {/* Upload Button */}
        {evaluationData && files.length > 0 && (
          <div className="mt-8">
            <button
              onClick={uploadToExperiment}
              className="w-full rounded-xl bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand/50 transition-colors"
            >
              Upload to Experiment
            </button>
            <p className="text-center text-xs text-brand/400 mt-2">
              Files will be saved to a new experiment and available in My Experiments
            </p>
          </div>
        )}

        {/* No files state */}
        {!files.length && !evaluationData && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No files selected</p>
            <p className="text-sm">
              Drag & drop CSV, JSON, or TXT files containing evaluation data
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}