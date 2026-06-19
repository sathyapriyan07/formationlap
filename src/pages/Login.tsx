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
    <div className="min-h-screen bg-dark-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-f1/10 border border-f1/20 mb-4">
            <Shield className="w-8 h-8 text-f1" />
          </div>
          <h1 className="font-display font-black text-2xl text-white uppercase tracking-tight">
            {mode === "signin" ? "Sign In" : "Create Account"}
          </h1>
          <p className="text-gray-500 text-xs font-mono mt-2">
            {mode === "signin" ? "Sign in to FOneGrid" : "Register for a new account"}
          </p>
          {!isSupabaseAuth && (
            <p className="text-yellow-500/70 text-[10px] font-mono mt-2">
              Demo mode — no real authentication
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl space-y-5">
          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-gray-400 mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                required
                className="w-full bg-black/40 border border-white/10 text-white rounded-lg pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-f1/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-gray-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full bg-black/40 border border-white/10 text-white rounded-lg pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-f1/50"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-f1/10 border border-f1/20 text-f1 text-xs font-mono text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-f1 hover:bg-f1-hover disabled:opacity-50 text-white font-bold text-sm py-3.5 rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-2"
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
              className="text-gray-500 hover:text-white text-xs font-mono transition-colors cursor-pointer"
            >
              {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
