import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  User,
  LogOut,
  ShieldCheck,
  Image,
  ChartBar,
  Calendar,
} from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication - if not authenticated, redirect to login
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  // Load user profile and prediction history
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;

        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });

        if (response.ok) {
          const user = await response.json();
          setUser(user);
        }
      } catch (err) {
        console.error("Failed to load user data:", err);
      }
    };

    loadUserData();
  }, [navigate]);

  const [user, setUser] = useState(null);
  const [predictions, setPredictions] = useState([]);

  // Load prediction history from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("bean_vision_prediction_history");
    if (stored) {
      setPredictions(JSON.parse(stored));
    }
  }, []);

  const handleLogout = async (e) => {
    e.preventDefault();
    localStorage.removeItem("access_token");
    // Clear prediction history on logout
    localStorage.removeItem("bean_vision_prediction_history");
    setUser(null);
    setPredictions([]);
    navigate("/login");
  };

  if (!user) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-md mx-auto">
          <div className="bg-brand-950 rounded-2xl p-8 text-white text-center shadow-xl">
            <Image className="h-12 w-12 mb-4 opacity-80" />
            <h2 className="text-2xl font-bold mb-2">Session Expired</h2>
            <p className="text-brand/300 mb-6">
              Please log in again to access the dashboard.
            </p>
            <button
              onClick={() => navigate("/login")}
              className="inline-flex items-center gap-2 rounded-md border-2 border-white/20 px-4 py-2 text-sm font-medium text-white/60 hover:bg-white/10 transition-colors"
            >
              Log In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-12">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* User Profile Sidebar */}
        <div className="lg:col-span-2 bg-brand-950 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center gap-4 mb-6">
            <Image
              className="w-14 h-14 rounded-full object-cover flex-shrink-0"
              />
            <div>
              <h3 className="text-xl font-bold text-white">{user.name}</h3>
              <p className="text-brand/300 text-sm">
                {user.email}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-sm text-brand/400 uppercase tracking-[0.1em]">Account stats</p>
              <p className="text-2xl font-bold text-white mt-1">
                {predictions.length} predictions
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10">
              <p className="text-xs text-brand/400">Member since</p>
              <p className="text-sm font-medium text-white">
                {new Date(user.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-10">
          <div className="bg-white rounded-2xl p-8 sm:p-10 shadow-xl mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-brand-950">
                Dashboard
              </h2>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-md border-2 border-brand/20 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand/20 transition-colors"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>

            {/* Prediction History Section */}
            {predictions.length > 0 ? (
              <div>
                <h3 className="text-xl font-semibold text-brand-900 mb-4">
                  Recent Predictions
                </h3>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {predictions.map((pred) => (
                    <div
                      key={pred.id}
                      className="flex items-center gap-3 rounded-md border border-brand/15 bg-brand/5 px-3 py-2 text-sm text-sage"
                    >
                      <Image
                        className="w-8 h-8 rounded flex-shrink-0"
                        />
                      <div className="flex-1">
                        <p className="font-medium text-brand-800">
                          {pred.predicted_class}
                        </p>
                        <p className="text-[10px] text-brand/50">
                          {new Date(pred.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <span className="text-xs text-brand/40">
                        {pred.model || "resnet50"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-brand/400">
                <Image className="h-12 w-12 mb-4 opacity-50" />
                <p>No predictions yet</p>
                <p className="mt-2">
                  Make a prediction on the Disease Prediction page to see it here.
                </p>
              </div>
            )}

            {/* User Profile Info */}
            <div className="mt-8 pt-8 border-t border-brand/10">
              <h3 className="text-font-medium text-brand-900 mb-4">Profile</h3>
              <p className="text-sm text-brand/500">
                Welcome to Bean Vision AI, {user.name}. You can use the Disease
                Detection page to classify bean leaf images and view your prediction
                history above.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}