import { useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  BarChart3,
  Database,
  Leaf,
  Menu,
  Microscope,
  ScanSearch,
  X,
} from "lucide-react";
import Home from "./pages/Home.jsx";
import Predict from "./pages/Predict.jsx";
import Dataset from "./pages/Dataset.jsx";
import Performance from "./pages/Performance.jsx";
import History from "./pages/History.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import ResearchWorkspace from "./pages/ResearchWorkspace.jsx";
import TrainingAnalytics from "./pages/TrainingAnalytics.jsx";
import ModelEvaluation from "./pages/ModelEvaluation.jsx";
import ModelComparison from "./pages/ModelComparison.jsx";
import ModelRegistry from "./pages/ModelRegistry.jsx";
import PredictionWorkspace from "./pages/PredictionWorkspace.jsx";
import MyExperiments from "./pages/MyExperiments.jsx";

const links = [
  { to: "/", label: "Overview", icon: Leaf, description: "Research summary" },
  { to: "/predict", label: "Disease Prediction", icon: ScanSearch, description: "Run inference" },
  { to: "/dataset", label: "Dataset", icon: Database, description: "Splits & distribution" },
  { to: "/performance", label: "Performance", icon: BarChart3, description: "Model evaluation" },
];

function SidebarContent({ onNavigate }) {
  const location = useLocation();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-6 pt-6">
        <NavLink to="/" onClick={onNavigate} className="group flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-brand-950 shadow-glow transition-transform duration-200 group-hover:scale-[1.02]">
            <Microscope className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-white">Bean Vision AI</p>
            <p className="text-[11px] font-medium tracking-wide text-white/55">Agricultural Intelligence</p>
          </div>
        </NavLink>
      </div>

      <nav className="flex-1 space-y-1.5 px-3">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">Platform</p>
        {links.map(({ to, label, icon: Icon, description }) => {
          const active = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition-all duration-200 ${
                active
                  ? "bg-white/12 text-white shadow-inner ring-1 ring-white/10"
                  : "text-white/65 hover:bg-white/6 hover:text-white"
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  active ? "bg-lime text-brand-950" : "bg-white/6 text-white/70 group-hover:bg-white/10 group-hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-5">{label}</p>
                <p className={`text-[11px] leading-4 ${active ? "text-white/60" : "text-white/40"}`}>{description}</p>
              </div>
            </NavLink>
          );
        })}
      </nav>

      <div className="px-4 pb-5 pt-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-lime/80">Research Prototype</p>
          <p className="mt-2 text-xs leading-5 text-white/55">
            AI-based bean leaf disease classification and evaluation platform.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const current = links.find((l) => l.to === location.pathname) || links[0];

  return (
    <div className="min-h-screen text-ink">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[280px] shrink-0 p-4 lg:block">
          <div className="sticky top-4 h-[calc(100vh-2rem)] overflow-hidden rounded-[2rem] bg-brand-950 shadow-[0_20px_60px_rgba(16,43,37,0.28)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(200,240,106,0.14),transparent_45%)]" />
            <div className="relative h-full">
              <SidebarContent />
            </div>
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button aria-label="Close menu" className="absolute inset-0 bg-brand-950/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] bg-brand-950 p-2 shadow-2xl">
              <div className="flex justify-end px-2 pt-2">
                <button onClick={() => setMobileOpen(false)} className="rounded-xl p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Close navigation">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 px-4 pt-4 sm:px-6 lg:px-8">
            <div className="app-panel flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <button
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-brand/10 bg-white text-brand-900 hover:bg-mist lg:hidden"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="app-kicker">Bean Vision AI</p>
                  <p className="truncate text-sm font-bold text-brand-950 sm:text-base">{current.label}</p>
                </div>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Research Platform
                </span>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mx-auto max-w-7xl animate-fade-up">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/predict" element={<Predict />} />
                <Route path="/history" element={<History />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/research-workspace" element={<ResearchWorkspace />} />
                <Route path="/training-analytics" element={<TrainingAnalytics />} />
                <Route path="/model-evaluation" element={<ModelEvaluation />} />
                <Route path="/model-comparison" element={<ModelComparison />} />
                <Route path="/model-registry" element={<ModelRegistry />} />
                <Route path="/prediction-workspace" element={<PredictionWorkspace />} />
                <Route path="/my-experiments" element={<MyExperiments />} />
                <Route path="/performance" element={<Performance />} />
                <Route path="/dataset" element={<Dataset />} />
              </Routes>
            </div>
          </main>

          <footer className="px-4 pb-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl border-t border-brand/10 px-1 pt-5 text-xs leading-5 text-sage sm:text-sm">
              Bean Vision AI · AI-Based Bean Leaf Disease Classification and Research Platform · Academic research prototype
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}