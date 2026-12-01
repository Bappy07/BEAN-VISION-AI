import { Link } from "react-router-dom";
import {
  ArrowRight,
  FlaskConical,
  Leaf,
  ScanSearch,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { CLASSES, TOTAL_IMAGES } from "../data.js";

const classMeta = {
  "Angular Leaf Spot": { tone: "bg-amber-50 text-amber-700 border-amber-200", icon: ScanSearch },
  Anthracnose: { tone: "bg-rose-50 text-rose-700 border-rose-200", icon: ShieldCheck },
  "Fresh Leaf": { tone: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: Leaf },
  "Mosaic Virus": { tone: "bg-violet-50 text-violet-700 border-violet-200", icon: FlaskConical },
  Rust: { tone: "bg-orange-50 text-orange-700 border-orange-200", icon: Sprout },
};

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-brand-950 px-6 py-8 text-white shadow-[0_20px_60px_rgba(16,43,37,0.22)] sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(200,240,106,0.22),transparent_35%),radial-gradient(circle_at_85%_10%,rgba(143,211,180,0.16),transparent_30%),linear-gradient(135deg,rgba(255,255,255,0.03),transparent_45%)]" />
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-lime/10 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_.9fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-lime/90">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
              Premium Research Platform
            </div>
            <h1 className="mt-5 max-w-3xl text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              Understanding bean leaf disease through
              <span className="text-lime"> intelligent vision.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/72 sm:text-base">
              An academic AI platform for exploring CNN and Vision Transformer approaches to bean leaf
              disease classification, with transparent dataset insights and model evaluation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/predict"
                className="inline-flex items-center gap-2 rounded-xl bg-lime px-5 py-3 text-sm font-semibold text-brand-950 transition hover:bg-lime-soft hover:shadow-glow"
              >
                Open Disease Prediction <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/performance"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                View Performance
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <HeroStat value={TOTAL_IMAGES.toLocaleString()} label="Labeled leaf images" />
            <HeroStat value={CLASSES.length} label="Disease categories" />
            <HeroStat value="224 × 224" label="Model input resolution" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <InfoCard
          title="AI-Driven Analysis"
          text="Upload a bean leaf image and receive model-backed class predictions when a trained checkpoint is configured."
          icon={ScanSearch}
        />
        <InfoCard
          title="Transparent Dataset"
          text="Explore class distribution, split strategy, and preprocessing decisions behind the research workflow."
          icon={DatabaseIcon}
        />
        <InfoCard
          title="Responsible Evaluation"
          text="Performance results are presented with explicit evaluation limitations and test-set context."
          icon={ShieldCheck}
        />
      </section>

      <section className="app-panel p-6 sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="app-kicker">Classification Scope</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-950">Five leaf condition classes</h2>
          </div>
          <p className="text-sm text-sage">Supported categories used by the research model.</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {CLASSES.map((c) => {
            const meta = classMeta[c] || { tone: "bg-mist text-brand-800 border-brand/10", icon: Leaf };
            const Icon = meta.icon;
            return (
              <div key={c} className="group rounded-2xl border border-brand/10 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-soft">
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${meta.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 font-semibold leading-6 text-brand-950">{c}</p>
                <p className="mt-1 text-xs text-sage">Model target class</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_.9fr]">
        <div className="app-panel p-6 sm:p-7">
          <p className="app-kicker">Research Status</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-950">Evaluation with documented limitations</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-sage sm:text-base">
            Results from the original experiments are reported alongside an evaluation limitation. A group-aware split has been prepared,
            but retraining and reevaluation on it remain future work.
          </p>
          <Link to="/performance" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-800 hover:text-brand-950">
            Review performance details <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="app-panel flex flex-col justify-between p-6 sm:p-7">
          <div>
            <p className="app-kicker">Workflow</p>
            <h3 className="mt-2 text-lg font-bold text-brand-950">From image to insight</h3>
          </div>
          <div className="mt-5 space-y-3">
            {["Upload a bean leaf image", "Run model inference", "Review confidence & probabilities"].map((step, i) => (
              <div key={step} className="flex items-center gap-3 rounded-xl bg-mist/60 px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-900 text-xs font-bold text-white">{i + 1}</span>
                <span className="text-sm font-medium text-brand-900">{step}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function HeroStat({ value, label }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/6 px-5 py-4 backdrop-blur-sm">
      <p className="text-2xl font-extrabold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-white/55">{label}</p>
    </div>
  );
}

function InfoCard({ title, text, icon: Icon }) {
  return (
    <div className="app-card p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-panel">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-mist text-brand-800">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-bold text-brand-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-sage">{text}</p>
    </div>
  );
}

function DatabaseIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <ellipse cx="12" cy="5" rx="7" ry="3" />
      <path d="M5 5v7c0 1.66 3.13 3 7 3s7-1.34 7-3V5" />
      <path d="M5 12v7c0 1.66 3.13 3 7 3s7-1.34 7-3v-7" />
    </svg>
  );
}