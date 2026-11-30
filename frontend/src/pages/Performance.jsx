import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LIMITATION, PERFORMANCE } from "../data.js";

export default function Performance() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold">Performance</h1>
        <p className="mt-2 text-sage">Original experimental results, reported with an evaluation limitation.</p>
      </div>

      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
        <p className="font-bold">Evaluation limitation</p>
        <p className="mt-2 text-sm leading-relaxed">{LIMITATION}</p>
      </div>

      <section className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand text-white">
            <tr>
              <th className="p-4">Model</th><th className="p-4">Correct</th><th className="p-4">Total</th>
              <th className="p-4">Accuracy</th><th className="p-4">Precision</th><th className="p-4">Recall</th>
              <th className="p-4">F1</th><th className="p-4">Test set</th>
            </tr>
          </thead>
          <tbody>
            {PERFORMANCE.map((r) => (
              <tr key={r.model} className="border-t border-brand/10">
                <td className="p-4 font-semibold">{r.model}</td>
                <td className="p-4">{r.correct}</td>
                <td className="p-4">{r.total}</td>
                <td className="p-4">{r.accuracy.toFixed(2)}%</td>
                <td className="p-4">{r.precision.toFixed(2)}%</td>
                <td className="p-4">{r.recall.toFixed(2)}%</td>
                <td className="p-4">{r.f1.toFixed(2)}%</td>
                <td className="p-4">{r.testSet}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-xl font-extrabold">Accuracy by model</h2>
        <p className="mb-4 text-xs text-sage">Note: the vertical axis starts at 95% to show small differences. Models 1–4 use the 477-image test set; Hybrid uses a filtered 343-image set, so these are not a direct same-test-set comparison.</p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={PERFORMANCE.map((r) => ({ name: r.model, accuracy: r.accuracy }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
              <YAxis domain={[95, 100]} unit="%" />
              <Tooltip formatter={(v) => `${v}%`} />
              <Bar dataKey="accuracy" fill="#527C69" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
