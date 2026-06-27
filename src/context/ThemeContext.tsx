import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";

export type ThemeType = "dark-cinema" | "technical-white";

interface ThemeContextType {
  theme: ThemeType;
  toggleTheme: () => void;
  setTheme: (theme: ThemeType) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeType>(() => {
    if (typeof window === "undefined") return "dark-cinema";
    const stored = window.localStorage.getItem("f1db-theme");
    return stored === "technical-white" ? "technical-white" : "dark-cinema";
  });

  useEffect(() => {
    // Keep the DOM in sync whenever the theme changes.
    const root = document.documentElement;
    const body = document.body;
    root.dataset.theme = theme;
    body.dataset.theme = theme;
    root.classList.toggle("theme-light", theme === "technical-white");
    body.classList.toggle("theme-light", theme === "technical-white");
    root.classList.toggle("theme-dark", theme === "dark-cinema");
    body.classList.toggle("theme-dark", theme === "dark-cinema");
    root.style.colorScheme = theme === "technical-white" ? "light" : "dark";
    body.style.colorScheme = theme === "technical-white" ? "light" : "dark";
    localStorage.setItem("f1db-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((current) => (current === "dark-cinema" ? "technical-white" : "dark-cinema"));
  };

  const setTheme = (nextTheme: ThemeType) => {
    setThemeState(nextTheme);
  };

  const value = useMemo(() => ({ theme, toggleTheme, setTheme }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
