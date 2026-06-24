import { useState, useRef, useEffect } from "react";

interface Option {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  className?: string;
}

export default function SearchableSelect({ value, onChange, options, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between bg-[#111111] border border-white/5 text-white text-sm font-bold uppercase tracking-wider py-4 px-5 outline-none cursor-pointer"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <span>{selected?.label || value}</span>
        <svg className={`w-4 h-4 text-[#E10600] transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 border border-white/5 bg-[#1a1a1a] shadow-xl max-h-72 flex flex-col">
          <div className="p-2 border-b border-white/5">
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full bg-black/40 text-white text-xs px-3 py-2 outline-none border border-white/5 placeholder:text-[#555]"
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={`w-full text-left px-5 py-3 text-sm font-bold uppercase tracking-wider transition-colors ${
                    opt.value === value
                      ? "text-[#E10600] bg-white/[0.03]"
                      : "text-white hover:bg-white/[0.03]"
                  }`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {opt.label}
                </button>
              ))
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-4">No results</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
