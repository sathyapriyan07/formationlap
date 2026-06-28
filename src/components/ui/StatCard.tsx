interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  accent?: string;
}

export default function StatCard({ label, value, unit, accent }: StatCardProps) {
  return (
    <div
      className="flex flex-col items-center justify-center p-4"
      style={{
        backgroundColor: "var(--app-surface)",
        border: "1px solid var(--app-border)",
        aspectRatio: "1 / 1",
      }}
    >
      <p className="text-[10px] font-semibold uppercase tracking-widest text-text-secondary mb-1">{label}</p>
      <p
        className="text-[22px] md:text-[28px] font-bold tabular-nums leading-none"
        style={{ fontFamily: "var(--font-mono)", color: accent || "var(--app-text)" }}
      >
        {value}
      </p>
      {unit && <p className="text-[9px] text-text-secondary mt-1 uppercase tracking-wider">{unit}</p>}
    </div>
  );
}
