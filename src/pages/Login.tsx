import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Shield, KeyRound, Mail, Lock, UserPlus } from "lucide-react";

export default function Login() {
  const { login, signup, isAdmin, isSupabaseAuth } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAdmin) {
    navigate("/admin", { replace: true });
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "signin") {
        const err = await login(email.trim(), password);
        if (err) {
          setError(err);
          setLoading(false);
          return;
        }
      } else {
        const err = await signup(email.trim(), password);
        if (err) {
          setError(err);
          setLoading(false);
          return;
        }
        if (isSupabaseAuth) {
          setMode("signin");
          setError("Account created! Check your email for confirmation, then sign in.");
          setLoading(false);
          return;
        }
      }
      navigate("/", { replace: true });
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-black">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 border border-f1-red/20 mb-4 bg-f1-red/10">
            <Shield className="w-8 h-8 text-f1-red" />
          </div>
          <h1 className="font-black text-2xl text-white uppercase tracking-tight font-display">
            {mode === "signin" ? "Sign In" : "Create Account"}
          </h1>
          <p className="text-text-secondary text-xs mt-2">
            {mode === "signin" ? "Sign in to FOneGrid" : "Register for a new account"}
          </p>
          {!isSupabaseAuth && (
            <p className="text-yellow-500/70 text-[10px] font-mono mt-2">
              Demo mode — no real authentication
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="border border-border p-6 space-y-5 bg-bg-surface">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                required
                className="w-full bg-black/40 border border-white/10 text-white pl-10 pr-4 py-3 font-mono text-sm outline-none transition-colors duration-150 focus:border-f1-red"
                style={{ borderRadius: 2 }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-text-secondary mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full bg-black/40 border border-white/10 text-white pl-10 pr-4 py-3 font-mono text-sm outline-none transition-colors duration-150 focus:border-f1-red"
                style={{ borderRadius: 2 }}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 border border-f1-red/20 text-f1-red text-xs font-mono text-center bg-f1-red/10">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-f1-red hover:bg-f1-red-dark disabled:opacity-50 text-white font-bold text-sm py-3.5 transition-all cursor-pointer flex items-center justify-center gap-2"
            style={{ borderRadius: 2 }}
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                {mode === "signin" ? <KeyRound className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
              </>
            )}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}
              className="text-text-secondary hover:text-white text-xs transition-colors cursor-pointer"
            >
              {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
