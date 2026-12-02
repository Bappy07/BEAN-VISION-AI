import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, ExternalLink, FlaskConical } from "lucide-react";
import { RESEARCH_MODELS } from "../data.js";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-brand/10 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-brand-950">{label}</p>
      <p className="text-xs text-sage">Accuracy: {Number(payload[0].value).toFixed(2)}%</p>
    </div>
  );
}

function ResultsTable({ rows }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-brand/10">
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
          {rows.map((r) => (
            <tr key={`${r.model}-${r.testSet}`}>
              <td className="font-semibold text-brand-950">{r.model}</td>
              <td>{r.correct}</td>
              <td>{r.total}</td>
              <td>
                <span className="inline-flex rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                  {Number(r.accuracy).toFixed(2)}%
                </span>
              </td>
              <td>{Number(r.precision).toFixed(2)}%</td>
              <td>{Number(r.recall).toFixed(2)}%</td>
              <td>{Number(r.f1).toFixed(2)}%</td>
              <td><span className="text-sage">{r.testSet}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Performance() {
  const topAccuracy = Math.max(...RESEARCH_MODELS.map((r) => r.accuracy));

  return (
    <div className="space-y-6">
      <section className="app-panel p-6 sm:p-8">
            <p className="app-kicker">Research Evaluation</p>
        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="app-title">Model research results</h1>
            <p className="app-subtitle">Research metrics and supporting files for the three current Bean Vision AI models.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-brand/10 bg-mist/60 px-4 py-3 text-sm font-medium text-brand-900">
            <FlaskConical className="h-4 w-4 text-sage" />
            {RESEARCH_MODELS.length} research sources
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard icon={Award} label="Reported Accuracy" value={`${topAccuracy.toFixed(2)}%`} detail="Highest value in original results" />
        <MetricCard icon={FlaskConical} label="Models Compared" value={RESEARCH_MODELS.length} detail="ResNet50, Swin-T, and hybrid" />
        <MetricCard icon={FlaskConical} label="Evaluation Set" value="477" detail="Group-aware test images" />
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Detailed Metrics</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Current research results</h2>
        <p className="mt-2 text-sm leading-6 text-sage">Metrics transcribed from the supplied ResNet50, Swin-T, and ResNet50–Swin-T Hybrid research files.</p>
        <div className="mt-5">
          <ResultsTable rows={RESEARCH_MODELS} />
        </div>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Research Model Performance</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Model comparison on group-aware test set</h2>
        <p className="mt-2 text-sm leading-6 text-sage">
          These results are based on the experimental evaluation of the three models
          using the same test dataset. The reported Hybrid result has not been independently reproduced.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-brand/10">
          <table className="app-table w-full">
            <thead>
              <tr>
                <th className="text-left">Model</th>
                <th className="text-left">Correct Predictions</th>
                <th className="text-left">Test Accuracy</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="font-semibold text-brand-950">ResNet50</td>
                <td>470 / 477</td>
                <td>
                  <div className="flex items-baseline">
                    <span className="text-sm font-medium text-brand-900">98.53%</span>
                  </div>
                </td>
              </tr>
              <tr className="border-b">
                <td className="font-semibold text-brand-950">Swin-T</td>
                <td>473 / 477</td>
                <td>
                  <div className="flex items-baseline">
                    <span className="text-sm font-medium text-brand-900">99.16%</span>
                  </div>
                </td>
              </tr>
              <tr className="border-b bg-mist/50">
                <td className="font-semibold text-brand-950">ResNet50-Swin-T Hybrid</td>
                <td>476 / 477</td>
                <td>
                  <div className="flex items-baseline">
                    <span className="text-sm font-medium text-brand-900">99.79%</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-6 text-sage">
          Highest accuracy: ResNet50-Swin-T Hybrid (99.79%).
        </p>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Visual Comparison</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Accuracy by model</h2>
        <p className="mt-3 max-w-4xl text-xs leading-6 text-sage sm:text-sm">
           All three displayed results use the supplied 477-image group-aware test set.
        </p>
        <div className="mt-6 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={RESEARCH_MODELS.map((r) => ({ name: r.model, accuracy: r.accuracy }))} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(16,43,37,0.08)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5D7F72" }} axisLine={false} tickLine={false} interval={0} />
              <YAxis domain={[95, 100]} unit="%" tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
              <Bar dataKey="accuracy" fill="#527C69" radius={[10, 10, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Reference</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Research Sources</h2>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-sage">
          Each card summarizes the supplied research files and provides an optional link to the corresponding report or research folder.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {RESEARCH_MODELS.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[270px] flex-col justify-between rounded-2xl border border-brand/10 bg-mist/20 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-brand/20 hover:bg-mist/40 hover:shadow-soft"
            >
              <div>
                <p className="app-kicker">{item.model}</p>
                <h3 className="mt-3 text-base font-bold leading-6 text-brand-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-sage">{item.description}</p>
                <p className="mt-3 text-xs font-medium leading-5 text-brand-800">{item.details}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-sage">
                  <span>Accuracy <strong className="text-brand-950">{item.accuracy.toFixed(2)}%</strong></span>
                  <span>Correct <strong className="text-brand-950">{item.correct}/{item.total}</strong></span>
                  <span>Precision <strong className="text-brand-950">{item.precision.toFixed(2)}%</strong></span>
                  <span>Recall <strong className="text-brand-950">{item.recall.toFixed(2)}%</strong></span>
                  <span>F1 <strong className="text-brand-950">{item.f1.toFixed(2)}%</strong></span>
                  <span>{item.testSet}</span>
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-800 transition group-hover:text-brand-950">
                {item.action}
                <ExternalLink className="h-4 w-4" />
              </div>
            </a>
          ))}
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
