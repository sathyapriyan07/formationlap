import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme, type ThemeMode } from "../context/ThemeContext";

const options: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

export default function ThemeSwitcher() {
  const { mode, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const current = options.find((o) => o.mode === mode) || options[1];
  const Icon = current.icon;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-9 h-9 flex items-center justify-center transition-colors rounded-lg"
        style={{ color: "var(--app-muted)" }}
        aria-label="Switch theme"
      >
        <Icon className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            transition={{ duration: 0.12, ease: "easeOut" }}
            className="absolute right-0 top-full mt-2 min-w-[140px] overflow-hidden z-50"
            style={{
              backgroundColor: "var(--app-surface)",
              border: "1px solid var(--app-border)",
              borderRadius: 12,
              boxShadow: "var(--app-shadow-md)",
            }}
          >
            {options.map((opt) => {
              const OptIcon = opt.icon;
              const active = opt.mode === mode;
              return (
                <button
                  key={opt.mode}
                  onClick={() => { setMode(opt.mode); setOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium transition-colors"
                  style={{
                    color: active ? "var(--app-text)" : "var(--app-muted)",
                    backgroundColor: active ? "var(--app-glass)" : "transparent",
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.backgroundColor = "var(--app-glass)"; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.backgroundColor = "transparent"; }}
                >
                  <OptIcon className="w-4 h-4" />
                  <span>{opt.label}</span>
                  {active && (
                    <motion.div
                      layoutId="theme-dot"
                      className="w-1.5 h-1.5 rounded-full ml-auto"
                      style={{ backgroundColor: "#E10600" }}
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
