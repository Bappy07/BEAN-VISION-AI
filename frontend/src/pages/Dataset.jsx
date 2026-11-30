import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CLASSES, CLASS_COUNTS, GROUP_AWARE_SPLIT, ORIGINAL_SPLIT, TOTAL_IMAGES } from "../data.js";

const chartData = CLASSES.map((name, i) => ({ name, images: CLASS_COUNTS[i] }));

export default function Dataset() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold">Dataset</h1>
        <p className="mt-2 text-sage">{TOTAL_IMAGES.toLocaleString()} bean leaf images across five classes.</p>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-extrabold">Class distribution</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="images" fill="#102B25" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold">Train / validation / test split</h2>
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand text-white">
              <tr><th className="p-4">Split</th><th className="p-4">Original</th><th className="p-4">Group-aware (new)</th></tr>
            </thead>
            <tbody>
              {["train", "validation", "test"].map((k) => (
                <tr key={k} className="border-t border-brand/10">
                  <td className="p-4 font-semibold capitalize">{k}</td>
                  <td className="p-4">{ORIGINAL_SPLIT[k].toLocaleString()}</td>
                  <td className="p-4">{GROUP_AWARE_SPLIT[k].toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-sage">
          The original split was used for the trained checkpoints. The group-aware split was prepared afterwards; the existing checkpoints were not retrained on it.
        </p>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-extrabold">Preprocessing and duplicate checking</h2>
        <p className="text-sage">
          Images are resized to 224 × 224. All 3,180 images were checked for exact duplicates using SHA-256 hashing. Near-duplicates
          were analyzed with perceptual hashing (pHash) and manual visual inspection.
        </p>
      </section>
    </div>
  );
}
