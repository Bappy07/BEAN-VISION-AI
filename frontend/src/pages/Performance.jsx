import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Award, FlaskConical } from "lucide-react";
import { LIMITATION, PERFORMANCE } from "../data.js";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-brand/10 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-brand-950">{label}</p>
      <p className="text-xs text-sage">Accuracy: {Number(payload[0].value).toFixed(2)}%</p>
    </div>
  );
}

export default function Performance() {
  const topAccuracy = Math.max(...PERFORMANCE.map((r) => r.accuracy));

  return (
    <div className="space-y-6">
      <section className="app-panel p-6 sm:p-8">
        <p className="app-kicker">Model Evaluation</p>
        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="app-title">Performance comparison</h1>
            <p className="app-subtitle">Original experimental results, reported transparently with an evaluation limitation.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-brand/10 bg-mist/60 px-4 py-3 text-sm font-medium text-brand-900">
            <FlaskConical className="h-4 w-4 text-sage" />
            {PERFORMANCE.length} evaluated models
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard icon={Award} label="Top Reported Accuracy" value={`${topAccuracy.toFixed(2)}%`} detail="Highest value in original results" />
        <MetricCard icon={FlaskConical} label="Models Compared" value={PERFORMANCE.length} detail="CNN, ViT, and hybrid variants" />
        <MetricCard icon={AlertTriangle} label="Evaluation Note" value="Limitation" detail="Group-overlap audit documented" tone="amber" />
      </section>

      <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-5 sm:p-6">
        <div className="flex gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-950">Evaluation limitation</p>
            <p className="mt-2 text-sm leading-7 text-amber-900/85">{LIMITATION}</p>
          </div>
        </div>
      </div>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Detailed Metrics</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Model results table</h2>
        <div className="mt-5 overflow-x-auto rounded-2xl border border-brand/10">
          <table className="app-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Correct</th>
                <th>Total</th>
                <th>Accuracy</th>
                <th>Precision</th>
                <th>Recall</th>
                <th>F1</th>
                <th>Test set</th>
              </tr>
            </thead>
            <tbody>
              {PERFORMANCE.map((r) => (
                <tr key={r.model}>
                  <td className="font-semibold text-brand-950">{r.model}</td>
                  <td>{r.correct}</td>
                  <td>{r.total}</td>
                  <td><span className="inline-flex rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">{r.accuracy.toFixed(2)}%</span></td>
                  <td>{r.precision.toFixed(2)}%</td>
                  <td>{r.recall.toFixed(2)}%</td>
                  <td>{r.f1.toFixed(2)}%</td>
                  <td><span className="text-sage">{r.testSet}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Visual Comparison</p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Accuracy by model</h2>
          </div>
        </div>
        <p className="mt-3 max-w-4xl text-xs leading-6 text-sage sm:text-sm">
          Note: the vertical axis starts at 95% to show small differences. Models 1–4 use the 477-image test set; Hybrid uses a filtered 343-image test set, so these are not a direct same-test-set comparison.
        </p>
        <div className="mt-6 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PERFORMANCE.map((r) => ({ name: r.model, accuracy: r.accuracy }))} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(16,43,37,0.08)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} interval={0} />
              <YAxis domain={[95, 100]} unit="%" tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
              <Bar dataKey="accuracy" fill="#527C69" radius={[10, 10, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, detail, tone = "default" }) {
  const toneClass = tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-mist text-brand-800";
  return (
    <div className="app-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-sage">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneClass}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-950">{value}</p>
      <p className="mt-1 text-xs text-sage">{detail}</p>
    </div>
  );
}