import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // If already authenticated, redirect to dashboard
    const token = localStorage.getItem("access_token");
    if (token) {
      navigate("/dashboard");
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("access_token", data.access_token);
        navigate("/dashboard");
      } else {
        setError(data.detail || "Login failed. Please check your credentials.");
        setLoading(false);
      }
    } catch (err) {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-950 to-mist p-6 sm:p-8">
      <div className="max-w-md mx-auto w-full">
        <div className="bg-white rounded-2xl p-8 sm:p-10 shadow-2xl max-w-md">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-brand-950">Welcome Back</h2>
            <button
              onClick={() => navigate("/register")}
              className="text-brand-600 text-sm font-medium hover:underline"
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-brand/20 bg-brand/5 p-4 mb-6">
              <p className="text-brand-400 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-brand-700 mb-2">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-brand/20 bg-white px-4 py-3 text-sm shadow-sm focus:border-brand-600 focus:ring-2 focus:ring-brand/30 transition-colors"
                placeholder="name@agriculture.example"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-brand-700 mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-brand/20 bg-white px-4 py-3 text-sm shadow-sm focus:border-brand-600 focus:ring-2 focus:ring-brand/30 transition-colors"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-brand/50 transition-colors"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-brand/50">
            <p>Don't have an account?</p>
            <a href="/register" className="font-medium text-brand-500 hover:underline">
              Create one
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}