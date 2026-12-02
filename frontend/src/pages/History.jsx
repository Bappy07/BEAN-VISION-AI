import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Delete,
  Image,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export default function History() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication - if not authenticated, redirect to login
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const history = JSON.parse(localStorage.getItem("bean_vision_prediction_history") || "[]");

  const deleteEntry = (id) => {
    const updated = history.filter((entry) => entry.id !== id);
    localStorage.setItem("bean_vision_prediction_history", JSON.stringify(updated));
  };

  if (!history || history.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-sage">
        <div className="text-center">
          <Image className="h-12 w-12 mb-4 opacity-50" />
          <p className="text-xl font-medium text-brand-900">No predictions yet</p>
          <p className="text-sm text-brand/60 mt-1">
            Run a prediction to see it here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-12">
      <div className="bg-brand-950 rounded-2xl p-6 mb-6 shadow-xl">
        <h2 className="text-2xl font-bold text-white mb-2">
          Prediction History
        </h2>
        <p className="text-brand/300 text-sm">
          {history.length} prediction{s
            .map((e) => e.predicted_class)
            .filter(((v, i, s) => s.indexOf(v) > i)(history.map((e) => e.predicted_class)))
            .length > 0 ? " with diverse results" : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {history.map((entry) => (
          <div
            key={entry.id}
            className="rounded-2xl border border-brand/10 bg-brand/5 p-4 hover:border-brand/20 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Image
                className="w-10 h-10 rounded flex-shrink-0"
                />
              <div className="flex-1">
                <p className="font-medium text-brand-950">
                  {entry.predicted_class}
                </p>
                <p className="text-sm text-brand/60">
                  {new Date(entry.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-brand/50">
                Model: {entry.model || "resnet50"}
              </span>
              <button
                onClick={() => deleteEntry(entry.id)}
                className="text-brand/40 text-xs font-medium hover:text-brand-600 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}