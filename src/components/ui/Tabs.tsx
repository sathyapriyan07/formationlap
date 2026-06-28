interface TabsProps {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
}

export default function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div
      className="flex overflow-x-auto no-scrollbar"
      style={{ borderBottom: "1px solid var(--app-border)" }}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className="shrink-0 px-5 h-10 text-[11px] font-bold uppercase tracking-widest transition-colors duration-150 relative"
            style={{
              color: isActive ? "var(--app-text)" : "var(--app-muted)",
              backgroundColor: isActive ? "#E10600" : "transparent",
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
