import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { supabase } from "../lib/db";
import { ActiveUser } from "../types";

interface AuthContextType {
  user: ActiveUser | null;
  login: (email: string, password: string, role: "admin" | "visitor") => Promise<string | null>;
  signup: (email: string, password: string, role: "admin" | "visitor") => Promise<string | null>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isSupabaseAuth: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getLocalUser(): ActiveUser | null {
  try {
    const saved = localStorage.getItem("f1db_user");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ActiveUser | null>(getLocalUser);
  const isSupabaseAuth = !!supabase;

  const syncLocalUser = (u: ActiveUser | null) => {
    setUser(u);
    if (u) {
      localStorage.setItem("f1db_user", JSON.stringify(u));
    } else {
      localStorage.removeItem("f1db_user");
    }
  };

  // On mount, try to recover Supabase session
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        checkUserRole(session.user.id, session.user.email);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        checkUserRole(session.user.id, session.user.email);
      } else {
        syncLocalUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkUserRole = async (userId: string, email: string | undefined) => {
    if (!supabase) return;
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    syncLocalUser({
      email: email || "unknown",
      role: data?.role === "admin" ? "admin" : "visitor"
    });
  };

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      // onAuthStateChange will pick up the session and set the user
      return null;
    }
    // Fallback: localStorage demo mode
    syncLocalUser({ email, role: "visitor" });
    return null;
  }, []);

  const signup = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (supabase) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) return error.message;
      // Trigger auto-creates user_roles row with role='visitor'
      // Admin role must be granted manually via Supabase dashboard
      return null;
    }
    syncLocalUser({ email, role: "visitor" });
    return null;
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    syncLocalUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isAdmin: user?.role === "admin", isSupabaseAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
