import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  CloudDownload,
  FileText,
  Image,
  Loader2,
  RefreshCcw,
  CheckCircle,
  X,
  Search,
  Folder,
} from "lucide-react";

export default function ResearchWorkspace() {
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({ type: "idle", message: "" });
  const [analysis, setAnalysis] = useState(null);
  const [fileType, setFileType] = useState("");
  const [fileContentPreview, setFileContentPreview] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const navigate = useNavigate();
  const ref = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => {
      // Limit to 5 files and 25MB total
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
      if (selectedFiles.length > 5) {
        setUploadStatus({
          type: "error",
          message: "Maximum 5 files allowed.",
        });
        return prev;
      }
      return [...prev, ...selectedFiles];
    });
    e.target.value = ""; // Reset input for repeated selection
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.effectAllowed = "copy";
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
      if (files.length + prev.length > 5) {
        setUploadStatus({
          type: "error",
          message: "Maximum 5 files allowed.",
        });
        return prev;
      }
      return [...prev, ...files];
    });

    // Process each file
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
      const fileType = detectFileType(
        contentBytes,
        file.name
      );

      setFileType(fileType);

      // Show preview
      const textDecoder = new TextDecoder();
      const preview = textDecoder.decode(contentBytes).substring(0, 500);
      setFileContentPreview(preview);

      // Analyze based on type
      let result = null;

      if (fileType === "csv") {
        // Parse CSV content
        const text = textDecoder.decode(contentBytes);
        const lines = text.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());

        result = {
          file_type: "csv",
          filename: file.name,
          headers,
          row_count: lines.length - 1,
          content_preview: preview,
        };

        // Try to determine CSV subtype
        const headerLower = headers.map((h) => h.toLowerCase());
        if (
          headerLower.some((h) => h.includes("epoch")) &&
          headerLower.some((h) => h.includes("accuracy"))
        ) {
          result.subtype = "training_history";
        } else if (
          headerLower.some((h) => h.includes("precision")) &&
          headerLower.some((h) => h.includes("recall"))
        ) {
          result.subtype = "classification_report";
        } else if (
          headerLower.some((h) => h.includes("confusion")) ||
          headerLower.length <= 10
        ) {
          result.subtype = "confusion_matrix";
        } else {
          result.subtype = "generic";
        }

      } else if (fileType === "json") {
        try {
          const jsonData = JSON.parse(textDecoder.decode(contentBytes));
          result = {
            file_type: "json",
            filename: file.name,
            subtype: "unknown",
            data_preview: JSON.stringify(jsonData, null, 2).substring(0, 300),
          };
          // Try to detect JSON subtype
          if ("epochs" in jsonData) {
            result.subtype = "training_history";
          } else if ("precision" in jsonData) {
            result.subtype = "classification_report";
          } else {
            result.subtype = "generic";
          }
        } catch (e) {
          result = {
            file_type: "json_error",
            filename: file.name,
            error: "Invalid JSON format.",
          };
        }

      } else if (fileType === "classification_report") {
        result = {
          file_type: "classification_report",
          filename: file.name,
          subtype: "txt_report",
          note: "TXT classification report - full analysis available after upload to experiment",
        };

      } else if (fileType === "confusion_matrix") {
        result = {
          file_type: "confusion_matrix",
          filename: file.name,
          subtype: "txt_matrix",
          note: "TXT confusion matrix - full analysis available after upload to experiment",
        };

      } else {
        result = {
          file_type: "unknown",
          filename: file.name,
          note: "Unsupported file type. Supported: CSV, JSON, TXT (classification reports, confusion matrices)",
        };
      }

      setAnalysis(result);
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
      setAnalysis({
        file_type: "error",
        filename: file.name,
        error: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeExistingFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const content = e.target.result;
        // Process the file content
        setFileContentPreview(content.substring(0, 500));
      }
    };
    reader.readAsText(file);
  };

  const uploadToExperiment = async () => {
    if (!files.length || !analysis) return;

    setUploadStatus({ type: "uploading", message: "Uploading files to experiment..." });

    try {
      // Create a new experiment to hold the uploaded files; the upload
      // endpoint requires an existing experiment id.
      const apiBase =
        import.meta.env.VITE_API_BASE_URL || "https://bean-vision-ai-api.onrender.com";
      const createResponse = await fetch(
        `${apiBase}/api/experiments?name=${encodeURIComponent(files[0]?.name || "Research Upload")}`,
        { method: "POST" }
      );
      if (!createResponse.ok) {
        const createError = await createResponse.json().catch(() => ({}));
        setUploadStatus({
          type: "error",
          message: createError.detail || "Failed to create experiment.",
        });
        return;
      }
      const { experiment_id } = await createResponse.json();

      // The backend accepts one file per upload request.
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch(
          `${apiBase}/api/experiments/${experiment_id}/upload`,
          { method: "POST", body: formData }
        );
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          setUploadStatus({
            type: "error",
            message: errorData.detail || "Upload failed.",
          });
          return;
        }
      }

      setUploadStatus({
        type: "success",
        message: "Files uploaded to experiment successfully!",
      });
      // Reset files and analysis
      setFiles([]);
      setAnalysis(null);
      setFileType("");
      setFileContentPreview("");
      navigate("/my-experiments");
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
          <h2 className="text-3xl font-bold text-brand-950">
            Research Workspace
          </h2>
          <button
            onClick={() => ref.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border-2 border-brand/40 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
            aria-label="Upload research files"
          >
            <X className="h-4 w-4" /> Upload Files
          </button>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-brand/20 bg-brand/5 rounded-2xl p-8 sm:p-10 mb-8 text-center cursor-pointer hover:border-brand/30 transition-colors">
          <div className="h-12 w-12 mx-auto mb-4 flex items-center justify-center">
            <Upload className="h-6 w-6 text-brand/40" />
          </div>
          <h3 className="text-lg font-medium text-brand-900 mb-2">
            Drag & drop research files here
          </h3>
          <p className="text-sm text-brand/400">
            CSV, JSON, TXT classification reports, or confusion matrices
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
                <div
                  key={index}
                  className="rounded-md border border-brand/15 bg-brand/5 p-3 text-xs text-brand/40"
                >
                  <span className="font-medium text-brand-800">{file.name}</span>
                  <span className="ml-auto">
                    {formatFileSize(file.size)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="bg-brand-50 rounded-2xl p-6 mb-8 border-t border-brand/10">
            <h4 className="text-font-medium text-brand-900 mb-4">
              Analysis Results
            </h4>

            {analysis.file_type === "csv" && (
              <div>
                <p className="text-sm text-brand/500 mb-2">File Type: {analysis.subtype || "generic"}</p>
                <p className="text-sm text-brand/500">
                  Headers: {analysis.headers?.join(", ") || "None"}
                </p>
                <p className="text-sm text-brand/500">
                  Rows: {analysis.row_count || 0}
                </p>

                {analysis.subtype === "training_history" && (
                  <div className="mt-4">
                    <p className="text-font-medium text-brand-800">Training History Detected</p>
                    <p className="text-sm text-brand/400">
                      Epoch range: {(
                        analysis.epochs
                          ? `${analysis.epochs[0]} - ${analysis.epochs[analysis.epochs.length - 1]}`
                          : "Detecting..."
                      )}
                      </p>
                    {analysis.best_val_epoch !== null && (
                      <p className="text-sm text-brand/400">
                        Best validation accuracy: {analysis.best_val_accuracy !== null
                          ? `${analysis.best_val_accuracy.toFixed(2)}%`
                          : "N/A"}
                      </p>
                    )}
                    {analysis.final_val_accuracy !== null && (
                      <p className="text-sm text-brand/400">
                        Final validation accuracy: {analysis.final_val_accuracy !== null
                          ? `${analysis.final_val_accuracy.toFixed(2)}%`
                          : "N/A"}
                      </p>
                    )}
                  </div>
                )}

                {analysis.subtype === "classification_report" && (
                  <div className="mt-4">
                    <p className="text-font-medium text-brand-800">Classification Report</p>
                    {analysis.overall_accuracy !== null && (
                      <p className="text-sm text-brand/400">
                        Overall Accuracy: {analysis.overall_accuracy.toFixed(2)}%
                      </p>
                    )}
                    {analysis.macro_avg && (
                      <p className="text-sm text-brand/400">
                        Macro F1: {analysis.macro_avg.f1_score !== null
                          ? `${analysis.macro_avg.f1_score.toFixed(2)}`
                          : "N/A"}
                      </p>
                    )}
                    {analysis.per_class && analysis.per_class.length > 0 && (
                      <p className="text-sm text-brand/400">
                        {analysis.per_class.length} classes detected
                      </p>
                    )}
                  </div>
                )}

                {analysis.subtype === "confusion_matrix" && (
                  <div className="mt-4">
                    <p className="text-font-medium text-brand-800">Confusion Matrix</p>
                    {analysis.overall_accuracy !== null && (
                      <p className="text-sm text-brand/400">
                        Overall Accuracy: {analysis.overall_accuracy.toFixed(2)}%
                      </p>
                    )}
                    {analysis.per_class_accuracy && analysis.per_class_accuracy.length > 0 && (
                      <p className="text-sm text-brand/400">
                        {analysis.per_class_accuracy.length} classes with accuracy data
                      </p>
                    )}
                  </div>
                )}

                {analysis.subtype === "generic" && (
                  <div className="mt-4 p-4 bg-brand/5 rounded-md">
                    <p className="text-sm text-brand/500">
                      Generic CSV file detected. Headers: {analysis.headers?.join(", ") ||
                        "None"}
                    </p>
                    <p className="text-sm text-brand/400">
                      Use the experiment upload to perform full analysis.
                    </p>
                  </div>
                )}
              </div>
            )}

            {analysis.file_type === "json" && (
              <div>
                <p className="text-sm text-brand/500 mb-2">JSON Subtype: {analysis.subtype || "unknown"}</p>
                {analysis.data_preview && (
                  <p className="text-xs text-brand/400 line-clamp-3">
                    {analysis.data_preview}
                  </p>
                )}
              </div>
            )}

            {analysis.file_type === "error" && (
              <div className="mt-4 p-4 rounded-md bg-red-500/10 border-red-500/20">
                <p className="text-red-400 text-sm">{analysis.error || "Unknown error"}</p>
              </div>
            )}

            {analysis.note && (
              <div className="mt-4 p-3 bg-brand/5 rounded-md text-sm text-brand/400">
                <p>{analysis.note}</p>
              </div>
            )}
          </div>
        )}

        {/* Upload Button */}
        {analysis && files.length > 0 && (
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
        {!files.length && !analysis && (
          <div className="mt-8 text-center text-brand/400">
            <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No files selected</p>
            <p className="text-sm">Drag & drop files or browse to upload</p>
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