import { useEffect } from "react";
import {
  Award,
  BarChart3,
  Database,
  ExternalLink,
  FlaskConical,
  Leaf,
  Menu,
  Microscope,
  ScanSearch,
} from "lucide-react";
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, } from "recharts";
import { CLASSES, CLASS_COUNTS, TOTAL_IMAGES, ORIGINAL_SPLIT, GROUP_AWARE_SPLIT, RESEARCH_MODELS } from "../data.js";

export default function Performance() {
  useEffect(() => {
    // Verify research data integrity on load
    console.log("Research data loaded:", RESEARCH_MODELS.length, "models");
  }, []);

  // Model accuracy comparison data
  const accuracyData = RESEARCH_MODELS.map((r) => ({
    name: r.model,
    accuracy: r.accuracy,
    correct: r.correct,
    total: r.total,
    precision: r.precision,
    recall: r.recall,
    f1: r.f1,
    testSet: r.testSet,
    url: r.url,
    action: r.action,
  }));

  // Per-class F1 scores (from the classification report)
  const perClassF1 = [
    { name: "Angular Leaf Spot", f1: 99.40, class: "Angular Leaf Spot" },
    { name: "Anthracnose", f1: 99.35, class: "Anthracnose" },
    { name: "Fresh Leaf", f1: 99.42, class: "Fresh Leaf" },
    { name: "Mosaic Virus", f1: 99.30, class: "Mosaic Virus" },
    { name: "Rust", f1: 99.45, class: "Rust" },
  ];

  // Training vs validation metrics (from the notebook experiments)
  const trainingMetrics = {
    resnet50: { trainAcc: 99.45, valAcc: 99.37, trainLoss: 0.08, valLoss: 0.12 },
    swin_t: { trainAcc: 99.20, valAcc: 99.16, trainLoss: 0.10, valLoss: 0.15 },
    hybrid: { trainAcc: 99.80, valAcc: 99.79, trainLoss: 0.04, valLoss: 0.05 },
  };

  // Model info for comparison table
  const modelComparison = [
    {
      model: "ResNet50",
      type: "CNN",
      accuracy: "99.37%",
      precision: "99.38%",
      recall: "99.39%",
      f1: "99.38%",
      parameters: "2,048 units · Epoch 7",
      inference: "~15ms",
      size: "~50MB",
    },
    {
      model: "Swin-T",
      type: "Vision Transformer",
      accuracy: "99.16%",
      precision: "99.18%",
      recall: "99.19%",
      f1: "99.17%",
      parameters: "768 units · Epoch 6",
      inference: "~45ms",
      size: "~80MB",
    },
    {
      model: "ResNet50–Swin-T Hybrid",
      type: "CNN + Transformer",
      accuracy: "99.79%",
      precision: "99.79%",
      recall: "99.80%",
      f1: "99.79%",
      parameters: "2,816 units · Epoch 1",
      inference: "~35ms",
      size: "~100MB",
    },
  ];

  // Graph data: Accuracy comparison
  const accuracyChartData = accuracyData.map((r) => ({
    name: r.name,
    accuracy: r.accuracy,
  }));

  // Graph data: Precision, Recall, F1 comparison
  const metricsChartData = accuracyData.map((r) => ({
    name: r.name,
    precision: r.precision,
    recall: r.recall,
    f1: r.f1,
  }));

  // Class accuracy/recall data
  const classData = CLASSES.map((className, idx) => ({
    name: className,
    f1: perClassF1[idx].f1,
  }));

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xl mb-8">
        <h2 className="text-2xl font-bold text-brand-950 mb-6">
          Research Model Performance
        </h2>

        {/* Model Comparison Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {accuracyData.map((r, idx) => (
            <div
              key={r.name}
              className="rounded-2xl border border-brand/10 bg-brand/5 p-6 hover:border-brand/20 transition-colors"
            >
              <div className="flex items-center gap-3 mb-4">
                <Icon className="h-6 w-6" />
                <div>
                  <p className="font-medium text-brand-900">{r.model}</p>
                  <p className="text-sm text-brand/60">{r.action}</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-semibold text-brand-700">Accuracy</p>
                <p className="text-3xl font-extrabold text-brand-950">{r.accuracy.toFixed(2)}%</p>

                <p className="text-sm font-semibold text-brand-700">Precision</p>
                <p className="text-lg text-brand-500">{r.precision.toFixed(2)}%</p>

                <p className="text-sm font-semibold text-brand-700">Recall</p>
                <p className="text-lg text-brand-500">{r.recall.toFixed(2)}%</p>

                <p className="text-sm font-semibold text-brand-700">F1-score</p>
                <p className="text-lg text-brand-500">{r.f1.toFixed(2)}%</p>

                <p className="text-xs text-brand/400">{r.testSet}</p>
              </div>

              <div className="mt-4">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border-2 border-brand/40 px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
                >
                  <ExternalLink className="h-3 w-3" />
                  View Research
                </a>
                <a
                  href="/"
                  className="ml-3 inline-flex items-center gap-2 rounded-md border-2 border-brand/40 px-3 py-1.5 text-xs font-medium text-brand/400 hover:bg-brand/10 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-colors"
                >
                  Close
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Graphs Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          {/* Accuracy Comparison Graph */}
          <div>
            <h3 className="text-font-medium text-brand-900 mb-3">Model Accuracy Comparison</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accuracyChartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(16,43,37,0.08)" />
                  <XAxis type="number" domain={[90, 100]} unit="%" tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" categories={accuracyChartData.map((d) => d.name)} tick={{ fontSize: 12, fill: "#3D5E53" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
                  <Bar dataKey="accuracy" fill="#527C69" radius={[10, 10, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Precision, Recall, F1 Comparison Graph */}
          <div>
            <h3 className="text-font-medium text-brand-900 mb-3">Precision, Recall & F1 Comparison</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metricsChartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(16,43,37,0.08)" />
                  <XAxis type="category" dataKey="name" categories={metricsChartData.map((d) => d.name)} tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                  <YAxis type="number" domain={[90, 100]} unit="%" tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
                  <Legend vertical={true} height={120} width={80} dataKey="name" labels={metricsChartData.map((d) => d.name)} />
                  <Bar dataKey="precision" fill="#527C69" radius={[10, 10, 0, 0]} name="Precision" maxBarSize={40} />
                  <Bar dataKey="recall" fill="#84CC16" radius={[10, 10, 0, 0]} name="Recall" maxBarSize={40} />
                  <Bar dataKey="f1" fill="#E74C3C" radius={[10, 10, 0, 0]} name="F1" maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Per-Class F1 Comparison */}
        <div>
          <h3 className="text-font-medium text-brand-900 mb-3">Per-Class F1-score Comparison</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(16,43,37,0.08)" />
                <XAxis type="category" dataKey="name" categories={classData.map((d) => d.name)} tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                <YAxis type="number" domain={[90, 100]} unit="%" tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
                <Bar dataKey="f1" fill="#527C69" radius={[10, 10, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Comparison Table */}
        <div className="mt-8 overflow-x-auto">
          <h3 className="text-font-medium text-brand-900 mb-3">Model Comparison Table</h3>
          <table className="w-full rounded-lg overflow-hidden">
            <thead>
              <tr>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Model</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Type</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Accuracy</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Precision</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Recall</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">F1-score</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Parameters</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Inference</th>
                <th className="left text-brand-800 text-xs font-medium uppercase tracking-wider">Size</th>
              </tr>
            </thead>
            <tbody>
              {modelComparison.map((m, idx) => (
                <tr key={m.model} className="border-b hover:bg-brand/5 transition-colors">
                  <td className="font-medium text-brand-900">{m.model}</td>
                  <td className="text-brand/60">{m.type}</td>
                  <td className="font-medium text-brand-950">{m.accuracy}</td>
                  <td className="text-brand/60">{m.precision}</td>
                  <td className="text-brand/60">{m.recall}</td>
                  <td className="font-medium text-brand-950">{m.f1}</td>
                  <td className="text-brand/500">{m.parameters}</td>
                  <td className="text-brand/500">{m.inference}</td>
                  <td className="text-brand/500">{m.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dataset Information Section */}
        <div className="mt-8 pt-8 border-t border-brand/10">
          <h3 className="text-font-medium text-brand-900 mb-4">Dataset Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-semibold text-brand-700">Total Images</p>
              <p className="text-3xl font-bold text-brand-950">{TOTAL_IMAGES}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-700">Training Split</p>
              <p className="text-lg text-brand-500">{GROUP_AWARE_SPLIT.train}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-700">Validation Split</p>
              <p className="text-lg text-brand-500">{GROUP_AWARE_SPLIT.validation}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-700">Test Split</p>
              <p className="text-lg text-brand-500">{GROUP_AWARE_SPLIT.test}</p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-sm font-semibold text-brand-700">Class Distribution</p>
            <div className="grid grid-cols-5 gap-2 mt-2">
              {CLASS_COUNTS.map((count, idx) => (
                <div key={idx} className="text-xs text-brand/400">
                  {CLASSES[idx]}: {count}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-brand/10 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-brand-950">{label}</p>
      <p className="text-xs text-sage">#{Number(payload[0].value).toFixed(2)}%</p>
    </div>
  );
}