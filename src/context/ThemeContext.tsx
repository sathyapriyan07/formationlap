import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type ThemeType = "dark-cinema";

interface ThemeContextType {
  theme: ThemeType;
  toggleTheme: () => void;
  setTheme: (theme: ThemeType) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme] = useState<ThemeType>("dark-cinema");

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    // Clean existing theme classes
    root.classList.remove("theme-dark-cinema", "theme-technical-white");
    body.classList.remove("theme-dark-cinema", "theme-technical-white");

    // Add current theme class
    root.classList.add("theme-dark-cinema");
    body.classList.add("theme-dark-cinema");

    // Persist
    localStorage.setItem("f1db-theme", "dark-cinema");
  }, []);

  const toggleTheme = () => {
    // No-op as the app is permanently in dark theme
  };

  const setTheme = () => {
    // No-op as the app is permanently in dark theme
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
