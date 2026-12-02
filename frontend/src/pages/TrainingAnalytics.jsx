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
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import {
  CLASSES,
  TOTAL_IMAGES,
  ORIGINAL_SPLIT,
  GROUP_AWARE_SPLIT,
} from "../data.js";

export default function TrainingAnalytics() {
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({
    type: "idle",
    message: "",
  });
  const [trainingData, setTrainingData] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedModel, setSelectedModel] = useState("ResNet50");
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
      const fileType = detectFileType(contentBytes, file.name);

      setFileType(fileType);

      if (fileType === "csv") {
        const text = new TextDecoder().decode(contentBytes);
        const lines = text.split("\n");
        const headers = lines[0].split(",").map((h) => h.trim());

        // Parse training history
        const history = parseTrainingHistoryFromCSV(headers, lines);

        setTrainingData({
          file_type: "training_history",
          filename: file.name,
          headers,
          epochs: history.epochs,
          train_accuracy: history.train_accuracy,
          val_accuracy: history.val_accuracy,
          train_loss: history.train_loss,
          val_loss: history.val_loss,
          best_val_accuracy: history.best_val_accuracy,
          best_val_epoch: history.best_val_epoch,
          final_train_accuracy: history.final_train_accuracy,
          final_val_accuracy: history.final_val_accuracy,
          overfitting_indication: history.overfitting_indication,
        });
      } else if (fileType === "json") {
        try {
          const jsonData = JSON.parse(new TextDecoder().decode(contentBytes));
          // Try to extract training data
          if (jsonData.epochs) {
            setTrainingData({
              file_type: "training_history_json",
              filename: file.name,
              epochs: jsonData.epochs,
              train_accuracy: jsonData.train_accuracy,
              val_accuracy: jsonData.val_accuracy,
              train_loss: jsonData.train_loss,
              val_loss: jsonData.val_loss,
            });
          } else {
            setTrainingData({
              file_type: "json",
              filename: file.name,
              data: jsonData,
              note: "Uploaded JSON file - analyzing structure",
            });
          }
        } catch (e) {
          setTrainingData({
            file_type: "json_error",
            filename: file.name,
            error: "Invalid JSON format.",
          });
        }
      } else {
        setTrainingData({
          file_type: "unsupported",
          filename: file.name,
          note: `File type ${fileType} selected. CSV and JSON supported for training history.`,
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
      setTrainingData({
        file_type: "error",
        filename: file.name,
        error: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const parseTrainingHistoryFromCSV = (
    headers,
    lines
  ) => {
    const history = {
      epochs: [],
      train_accuracy: [],
      val_accuracy: [],
      train_loss: [],
      val_loss: [],
    };

    // Column mapping
    const headerLower = headers.map((h) => h.toLowerCase());
    let epochIdx = null,
      trainAccIdx = null,
      valAccIdx = null,
      trainLossIdx = null,
      valLossIdx = null;

    const keywordMap = {
      epoch: ["epoch", "epochs"],
      train_accuracy: ["train_accuracy", "train accuracy", "accuracy"],
      val_accuracy: ["val_accuracy", "val accuracy", "validation accuracy"],
      train_loss: ["train_loss", "train loss", "loss"],
      val_loss: ["val_loss", "val loss", "validation loss"],
    };

    for (const [key, variations] of Object.entries(keywordMap)) {
      for (let i = 0; i < headers.length; i++) {
        const hLower = headers[i].toLowerCase();
        if (variations.some((v) => hLower.includes(v))) {
          if (key === "epoch") epochIdx = i;
          if (key === "train_accuracy") trainAccIdx = i;
          if (key === "val_accuracy") valAccIdx = i;
          if (key === "train_loss") trainLossIdx = i;
          if (key === "val_loss") valLossIdx = i;
        }
      }
    }

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      if (epochIdx !== null && epochIdx < values.length) {
        const epoch = parseFloat(values[epochIdx]);
        if (!isNaN(epoch)) {
          history.epochs.push(epoch);
        }
        if (trainAccIdx !== null && trainAccIdx < values.length) {
          const acc = parseFloat(values[trainAccIdx]);
          if (!isNaN(acc)) history.train_accuracy.push(acc);
        }
        if (valAccIdx !== null && valAccIdx < values.length) {
          const val = parseFloat(values[valAccIdx]);
          if (!isNaN(val)) history.val_accuracy.push(val);
        }
        if (trainLossIdx !== null && trainLossIdx < values.length) {
          const loss = parseFloat(values[trainLossIdx]);
          if (!isNaN(loss)) history.train_loss.push(loss);
        }
        if (valLossIdx !== null && valLossIdx < values.length) {
          const vl = parseFloat(values[valLossIdx]);
          if (!isNaN(vl)) history.val_loss.push(vl);
        }
      }
    }

    // Sort by epoch
    if (history.epochs.length > 0) {
      const sorted = history.epochs.map((_, i) => [history.epochs[i], i]);
      sorted.sort((a, b) => a[0] - b[0]);
      const map = new Map(sorted.map(([_, i]) => [i, i]));
      history.epochs = sorted.map(([, i]) => history.epochs[i]);
      history.train_accuracy = history.train_accuracy.map((_, i) => history.train_accuracy[map.get(i)]);
      history.val_accuracy = history.val_accuracy.map((_, i) => history.val_accuracy[map.get(i)]);
      history.train_loss = history.train_loss.map((_, i) => history.train_loss[map.get(i)]);
      history.val_loss = history.val_loss.map((_, i) => history.val_loss[map.get(i)]);
    }

    // Calculate metrics
    history.best_val_accuracy =
      history.val_accuracy.length > 0
        ? Math.max(...history.val_accuracy)
        : null;
    history.best_val_epoch =
      history.epochs[history.val_accuracy.index(history.best_val_accuracy)] ||
      null;
    history.final_train_accuracy =
      history.train_accuracy.length > 0
        ? history.train_accuracy[history.train_accuracy.length - 1]
        : null;
    history.final_val_accuracy =
      history.val_accuracy.length > 0 ? history.val_accuracy[history.val_accuracy.length - 1] : null;
    history.overfitting_indication = detectOverfitting(history);

    return history;
  };

  const detectOverfitting = (history) => {
    if (
      history.val_accuracy.length === 0 ||
      history.train_accuracy.length === 0
    ) {
      return null;
    }
    const finalTrain = history.train_accuracy[history.train_accuracy.length - 1];
    const finalVal = history.val_accuracy[history.val_accuracy.length - 1];
    const gap = finalTrain - finalVal;
    if (gap > 0.15) {
      return `Potential overfitting: train ${finalTrain.toFixed(
        2
      )}% vs val ${finalVal.toFixed(2)}% (gap: ${gap.toFixed(2)}%)`;
    } else if (gap > 0.05) {
      return `Mild overfitting: train ${finalTrain.toFixed(
        2
      )}% vs val ${finalVal.toFixed(2)}% (gap: ${gap.toFixed(2)}%)`;
    }
    return null;
  };

  const uploadToExperiment = async () => {
    if (!files.length || !trainingData) return;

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
        setTrainingData(null);
        setFileType("");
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
          <h2 className="text-3xl font-bold text-brand-950">
            Training Analytics
          </h2>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-brand/20 bg-brand/5 rounded-2xl p-8 sm:p-10 mb-8 text-center cursor-pointer hover:border-brand/30 transition-colors">
          <div className="h-12 w-12 mx-auto mb-4 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-brand/40" />
          </div>
          <h3 className="text-lg font-medium text-brand-900 mb-2">
            Drag & drop training history files here
          </h3>
          <p className="text-sm text-brand/400">
            CSV files with epoch, train_accuracy, val_accuracy, train_loss, val_loss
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

        {/* Analysis Results */}
        {trainingData && (
          <div className="bg-brand/50 rounded-2xl p-6 mb-8 border-t border-brand/10">
            <h4 className="text-font-medium text-brand-900 mb-4">
              Training History: {trainingData.filename}
            </h4>

            {trainingData.epochs && trainingData.epochs.length > 0 && (
              <div className="mb-6">
                <p className="text-sm text-brand/500">
                  Epochs: {trainingData.epochs.length}
                </p>
                <p className="text-sm text-brand/500">
                  Best Validation Accuracy:{" "}
                  {trainingData.best_val_accuracy !== null
                    ? `${trainingData.best_val_accuracy.toFixed(2)}%`
                    : "N/A"}
                </p>
                <p className="text-sm text-brand/500">
                  Best Validation Epoch:{" "}
                  {trainingData.best_val_epoch !== null
                    ? `${trainingData.best_val_epoch}`
                    : "N/A"}
                </p>
                <p className="text-sm text-brand/500">
                  Final Training Accuracy:{" "}
                  {trainingData.final_train_accuracy !== null
                    ? `${trainingData.final_train_accuracy.toFixed(2)}%`
                    : "N/A"}
                </p>
                <p className="text-sm text-brand/500">
                  Final Validation Accuracy:{" "}
                  {trainingData.final_val_accuracy !== null
                    ? `${trainingData.final_val_accuracy.toFixed(2)}%`
                    : "N/A"}
                </p>
                {trainingData.overfitting_indication && (
                  <p className="text-sm font-medium text-brand/400">
                    {trainingData.overfitting_indication}
                  </p>
                )}
              </div>
            )}

            {/* Graphs */}
            {trainingData.epochs && trainingData.epochs.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Training Accuracy Graph */}
                <div>
                  <h5 className="text-font-small text-brand/800 mb-2">
                    Training Accuracy
                  </h5>
                  <ResponsiveContainer width="100%" height="200">
                    <LineChart data={{
                      labels: trainingData.epochs,
                      datasets: [
                        {
                          label: "Training",
                          data: trainingData.train_accuracy.map((acc) => ({ x: trainingData.epochs[trainingData.train_accuracy.index(acc)], y: acc })),
                          fill: false,
                          borderColor: "#527C69",
                          tension: 0.1,
                        },
                      ],
                    }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Legend />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Validation Accuracy Graph */}
                <div>
                  <h5 className="text-font-small text-brand/800 mb-2">
                    Validation Accuracy
                  </h5>
                  <ResponsiveContainer width="100%" height="200">
                    <LineChart data={{
                      labels: trainingData.epochs,
                      datasets: [
                        {
                          label: "Validation",
                          data: trainingData.val_accuracy.map((acc) => ({ x: trainingData.epochs[trainingData.val_accuracy.index(acc)], y: acc })),
                          fill: false,
                          borderColor: "#E74C3C",
                          tension: 0.1,
                        },
                      ],
                    }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Legend />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Training Loss Graph */}
                <div>
                  <h5 className="text-font-small text-brand/800 mb-2">
                    Training Loss
                  </h5>
                  <ResponsiveContainer width="100%" height="200">
                    <LineChart data={{
                      labels: trainingData.epochs,
                      datasets: [
                        {
                          label: "Training",
                          data: trainingData.train_loss.map((loss) => ({ x: trainingData.epochs[trainingData.train_loss.index(loss)], y: loss })),
                          fill: false,
                          borderColor: "#84CC16",
                          tension: 0.1,
                        },
                      ],
                    }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Legend />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Validation Loss Graph */}
                <div>
                  <h5 className="text-font-small text-brand/800 mb-2">
                    Validation Loss
                  </h5>
                  <ResponsiveContainer width="100%" height="200">
                    <LineChart data={{
                      labels: trainingData.epochs,
                      datasets: [
                        {
                          label: "Validation",
                          data: trainingData.val_loss.map((loss) => ({ x: trainingData.epochs[trainingData.val_loss.index(loss)], y: loss })),
                          fill: false,
                          borderColor: "#E74C3C",
                          tension: 0.1,
                        },
                      ],
                    }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Legend />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {trainingData.overfitting_indication && (
              <div className="mt-4 p-3 bg-brand/5 rounded-md text-sm text-brand/400">
                <p>{trainingData.overfitting_indication}</p>
              </div>
            )}
          </div>
        )}

        {/* No files state */}
        {!files.length && !trainingData && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No files selected</p>
            <p className="text-sm">
              Drag & drop CSV or JSON files containing training history data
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