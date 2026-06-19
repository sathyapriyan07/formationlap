import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type ThemeType = "dark-cinema" | "technical-white";

interface ThemeContextType {
  theme: ThemeType;
  toggleTheme: () => void;
  setTheme: (theme: ThemeType) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeType>(() => {
    const savedTheme = localStorage.getItem("f1db-theme");
    return (savedTheme as ThemeType) || "dark-cinema";
  });

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    // Clean existing theme classes
    root.classList.remove("theme-dark-cinema", "theme-technical-white");
    body.classList.remove("theme-dark-cinema", "theme-technical-white");

    // Add current theme class
    root.classList.add(`theme-${theme}`);
    body.classList.add(`theme-${theme}`);

    // Persist
    localStorage.setItem("f1db-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === "dark-cinema" ? "technical-white" : "dark-cinema"));
  };

  const setTheme = (newTheme: ThemeType) => {
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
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
