import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Database, Layers, ScanSearch } from "lucide-react";
import { CLASSES, CLASS_COUNTS, GROUP_AWARE_SPLIT, ORIGINAL_SPLIT, TOTAL_IMAGES } from "../data.js";

const chartData = CLASSES.map((name, i) => ({ name, images: CLASS_COUNTS[i] }));

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-brand/10 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-brand-950">{label}</p>
      <p className="text-xs text-sage">{payload[0].value.toLocaleString()} images</p>
    </div>
  );
}

export default function Dataset() {
  return (
    <div className="space-y-6">
      <section className="app-panel p-6 sm:p-8">
        <p className="app-kicker">Dataset Intelligence</p>
        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="app-title">Dataset composition and split strategy</h1>
            <p className="app-subtitle">
              {TOTAL_IMAGES.toLocaleString()} bean leaf images across five classes, with original and group-aware split reporting.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-brand/10 bg-mist/60 px-4 py-3 text-sm font-medium text-brand-900">
            <Database className="h-4 w-4 text-sage" />
            {TOTAL_IMAGES.toLocaleString()} total images
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Layers} label="Classes" value={CLASSES.length} detail="Disease/condition categories" />
        <SummaryCard icon={ScanSearch} label="Image Size" value="224 × 224" detail="Model input resolution" />
        <SummaryCard icon={Database} label="Total Images" value={TOTAL_IMAGES.toLocaleString()} detail="Labeled dataset samples" />
      </section>

      <section className="app-panel p-6 sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="app-kicker">Distribution</p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Class distribution</h2>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(16,43,37,0.08)" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} interval={0} />
              <YAxis tick={{ fontSize: 12, fill: "#5D7F72" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,43,37,0.04)" }} />
              <Bar dataKey="images" fill="#163832" radius={[10, 10, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Split Strategy</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Train / validation / test split</h2>
        <div className="mt-5 overflow-x-auto rounded-2xl border border-brand/10">
          <table className="app-table">
            <thead>
              <tr>
                <th>Split</th>
                <th>Original</th>
                <th>Group-aware (new)</th>
              </tr>
            </thead>
            <tbody>
              {["train", "validation", "test"].map((k) => (
                <tr key={k}>
                  <td className="font-semibold capitalize text-brand-950">{k}</td>
                  <td>{ORIGINAL_SPLIT[k].toLocaleString()}</td>
                  <td>{GROUP_AWARE_SPLIT[k].toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm leading-6 text-sage">
          The original split was used for the trained checkpoints. The group-aware split was prepared afterwards; the existing checkpoints were not retrained on it.
        </p>
      </section>

      <section className="app-panel p-6 sm:p-7">
        <p className="app-kicker">Data Quality</p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-brand-950">Preprocessing and duplicate checking</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-sage sm:text-base">
          Images are resized to 224 × 224. All 3,180 images were checked for exact duplicates using SHA-256 hashing. Near-duplicates
          were analyzed with perceptual hashing (pHash) and manual visual inspection.
        </p>
      </section>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="app-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-sage">{label}</p>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist text-brand-800">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-950">{value}</p>
      <p className="mt-1 text-xs text-sage">{detail}</p>
    </div>
  );
}