import { NavLink, Route, Routes } from "react-router-dom";
import { Microscope } from "lucide-react";
import Home from "./pages/Home.jsx";
import Predict from "./pages/Predict.jsx";
import Dataset from "./pages/Dataset.jsx";
import Performance from "./pages/Performance.jsx";

const links = [
  ["/", "Home"],
  ["/predict", "Disease Prediction"],
  ["/dataset", "Dataset"],
  ["/performance", "Performance"],
];

export default function App() {
  return (
    <div className="min-h-screen text-brand">
      <header className="sticky top-0 z-10 border-b border-brand/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-extrabold tracking-tight">
            <Microscope className="h-6 w-6 text-sage" /> BEAN VISION AI
          </NavLink>
          <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  isActive ? "text-brand underline decoration-lime decoration-4 underline-offset-8" : "text-sage hover:text-brand"
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/dataset" element={<Dataset />} />
          <Route path="/performance" element={<Performance />} />
        </Routes>
      </main>

      <footer className="border-t border-brand/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-sage">
          BEAN VISION AI · AI-Based Bean Leaf Disease Classification and Research Platform · Academic research prototype
        </div>
      </footer>
    </div>
  );
}
