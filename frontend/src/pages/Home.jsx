import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CLASSES, TOTAL_IMAGES } from "../data.js";

export default function Home() {
  return (
    <div className="space-y-16">
      <section className="rounded-3xl bg-brand p-8 text-white md:p-14">
        <p className="mb-3 text-sm font-bold uppercase tracking-widest text-lime">Bean Vision AI</p>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-tight md:text-5xl">
          Understanding Bean Leaf Diseases Through Deep Learning
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-white/80">
          An academic research platform exploring CNN and Vision Transformer architectures for bean leaf disease classification.
        </p>
        <Link to="/predict" className="mt-8 inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 font-bold text-brand">
          Try disease prediction <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Stat value={TOTAL_IMAGES.toLocaleString()} label="Labeled leaf images" />
        <Stat value={CLASSES.length} label="Disease categories" />
        <Stat value="224 × 224" label="Input resolution" />
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-extrabold">Five classes</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CLASSES.map((c) => (
            <div key={c} className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="font-bold">{c}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-8 shadow-sm">
        <h2 className="mb-3 text-2xl font-extrabold">Research status</h2>
        <p className="text-sage">
          Results from the original experiments are reported with an evaluation limitation. A group-aware split has been prepared,
          but retraining and reevaluation on it are still future work.{" "}
          <Link to="/performance" className="font-semibold text-brand underline decoration-lime decoration-4">See the performance page</Link>.
        </p>
      </section>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <p className="text-3xl font-extrabold">{value}</p>
      <p className="mt-1 text-sm text-sage">{label}</p>
    </div>
  );
}
