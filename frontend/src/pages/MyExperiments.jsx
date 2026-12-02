import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Loader2,
  CheckCircle,
  X,
  FileText,
  Folder,
  Delete,
  AlertTriangle,
} from "lucide-react";
import {
  listUserExperiments,
  loadExperiment,
  deleteExperiment,
} from "../app/experiment_service";

export default function MyExperiments() {
  const [experiments, setExperiments] = useState([]);
  const [selectedExperiment, setSelectedExperiment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteExperimentId, setDeleteExperimentId] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState({ type: "idle", message: "" });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const navigate = useNavigate();
  const ref = useRef(null);

  const loadExperiments = async () => {
    setIsLoading(true);
    try {
      const exps = await listUserExperiments("test@example.com");
      setExperiments(exps);
    } catch (error) {
      console.error("Failed to load experiments:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => {
      const totalSize = prev.reduce(
        (sum, f) => sum + f.size,
        0
      ) + selectedFiles.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > 25 * 1024 * 1024) {
        setUploadStatus?.({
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
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    setFiles(prev => {
      const totalSize = prev.reduce(
        (sum, f) => sum + f.size,
        0
      ) + files.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > 25 * 1024 * 1024) {
        setUploadStatus?.({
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
    setIsAnalyzing?.(true);
    setUploadStatus?.({
      type: "uploading",
      message: `Analyzing ${file.name}...`,
    });

    try {
      const fileContent = await file.arrayBuffer();
      const result = await saveFileToExperiment(
        selectedExperiment?.experiment_id || "",
        file,
        fileContent
      );

      if (result) {
        setUploadStatus?.({
          type: "success",
          message: `File analyzed: ${result.file_type}`,
        });
      }
    } catch (error) {
      setUploadStatus?.({
        type: "error",
        message: error.message || "Failed to analyze file.",
      });
    } finally {
      setIsAnalyzing?.(false);
    }
  };

  const saveFileToExperiment = async (
    experimentId,
    file,
    fileContent
  ) => {
    try {
      const formData = new FormData();
      formData.append("files", file, file.name);
      const response = await fetch(
        `/api/experiments/${experimentId}/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (response.ok) {
        // Reload experiments
        loadExperiments();
        setUploadStatus?.({
          type: "success",
          message: "File uploaded to experiment successfully!",
        });
      } else {
        const errorData = await response.json();
        setUploadStatus?.({
          type: "error",
          message: errorData.detail || "Upload failed.",
        });
      }
      return true;
    } catch (error) {
      setUploadStatus?.({
        type: "error",
        message: error.message || "Upload failed.",
      });
      return false;
    }
  };

  const confirmDelete = (id) => {
    setDeleteExperimentId(id);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteExperimentId) {
      const success = await deleteExperiment(deleteExperimentId, "test@example.com");
      if (success) {
        setUploadStatus?.({
          type: "success",
          message: "Experiment deleted successfully!",
        });
        loadExperiments();
      } else {
        setUploadStatus?.({
          type: "error",
          message: "Failed to delete experiment.",
        });
      }
    }
    setShowDeleteConfirm(false);
    setDeleteExperimentId("");
  };

  const exportExperimentData = (exp) => {
    // Create a downloadable JSON of the experiment data
    const data = {
      experiment_id: exp.experiment_id,
      name: exp.name,
      model_name: exp.model_name,
      created_at: exp.created_at,
      updated_at: exp.updated_at,
      file_count: exp.file_count,
      files: exp.files,
      metrics: exp.metrics,
      notes: exp.notes,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exp.name || "experiment"}_${exp.experiment_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-brand-950 p-6 sm:p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-brand-900">
            My Experiments
          </h2>
          {selectedExperiment && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-brand/400">
                {selectedExperiment.name}
              </span>
              <button
                onClick={() => setSelectedExperiment(null)}
                className="ml-2 text-brand-400 hover:text-brand-300 text-sm"
                aria-label="Close experiment"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <button
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-2 rounded-md border-2 border-brand/40 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
            aria-label="Create new experiment"
          >
            <FileText className="h-4 w-4" /> New Experiment
          </button>
        </div>

        {/* Experiments List */}
        {isLoading && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-8 w-8 mx-auto mb-4 opacity-50" />
            <p>Loading experiments...</p>
          </div>
        )}

        {!isLoading && experiments.length === 0 && !selectedExperiment && (
          <div className="mt-8 text-center text-brand/400">
            <Loader2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No experiments found</p>
            <p className="text-sm">
              Create your first experiment by uploading research files
            </p>
          </div>
        )}

        {experiments.length > 0 && !selectedExperiment && (
          <div className="space-y-4">
            {experiments.map((exp) => (
              <div
                key={exp.experiment_id}
                className="rounded-md border border-brand/15 bg-brand/5 p-4 hover:border-brand/20 transition-colors cursor-pointer"
                onClick={() => setSelectedExperiment(exp)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-brand/5 flex items-center justify-center">
                    <span className="text-brand-600 font-medium text-xs">
                      {exp.name.substring(0, 2)}
                    </span>
                  </div>
                  <div>
                    <h5 className="font-medium text-brand-800">
                      {exp.name || "Unnamed Experiment"}
                    </h5>
                    <p className="text-xs text-brand/400">
                      {exp.file_count} files • {exp.model_name} • {new Date(
                        exp.created_at
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex justify-between text-xs text-brand/500">
                  <span>Created: {new Date(exp.created_at).toLocaleDateString()}</span>
                  <button
                    onClick={() => confirmDelete(exp.experiment_id)}
                    className="text-brand/400 hover:text-brand-300"
                    aria-label="Delete experiment"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Selected Experiment Details */}
        {selectedExperiment && (
          <div className="mt-8 pt-8 border-t border-brand/10">
            <h3 className="text-font-medium text-brand-900 mb-4">
              {selectedExperiment.name || "Experiment Details"}
            </h3>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-sm text-brand/500">Experiment ID</p>
                <p className="font-mono text-brand-800">{selectedExperiment.experiment_id}</p>
              </div>
              <div>
                <p className="text-sm text-brand/500">Model</p>
                <p className="font-medium text-brand-800">
                  {selectedExperiment.model_name || "Not specified"}
                </p>
              </div>
              <div>
                <p className="text-sm text-brand/500">Created</p>
                <p className="font-medium text-brand-800">
                  {new Date(selectedExperiment.created_at).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-brand/500">Files</p>
                <p className="font-medium text-brand-800">
                  {selectedExperiment.file_count || 0} files
                </p>
              </div>
            </div>

            {selectedExperiment.files && selectedExperiment.files.length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-brand/500 mb-2">Files ({selectedExperiment.file_count})</p>
                <div className="grid grid-cols-2 gap-2">
                  {selectedExperiment.files.map((f, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-brand/15 bg-brand/5 p-2 text-xs">
                      <span className="font-small text-brand-600">{f.filename}</span>
                      <span className="text-brand/400">{f.file_type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedExperiment(null)}
              className="w-full rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
            >
              Close Experiment
            </button>
          </div>
        )}

        {/* Upload new files to selected experiment */}
        {selectedExperiment && (
          <div className="mt-8">
            <button
              onClick={() => setShowUpload(true)}
              className="w-full rounded-md border-2 border-brand/40 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
              aria-label="Upload files to experiment"
            >
              <FileText className="h-4 w-4 ml-2" /> Upload Files to Experiment
            </button>
          </div>
        )}

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-brand-950/60 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
              <h3 className="text-font-medium text-brand-900 mb-4">
                Delete Experiment
              </h3>
              <p className="text-sm text-brand/500 mb-4">
                Are you sure you want to delete this experiment and all its files?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 rounded-md border border-brand/20 px-4 py-2 text-sm font-medium text-brand-400 hover:bg-brand/10 cancel"
                  aria-label="Cancel"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-500"
                  aria-label="Delete"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}