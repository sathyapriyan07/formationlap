interface TireCompoundBadgeProps {
  compound: string;
  size?: "sm" | "md" | "lg";
}

const COMPOUND_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  soft: { bg: "#E8002D", text: "#ffffff", label: "SOFT" },
  medium: { bg: "#FFD700", text: "#000000", label: "MEDIUM" },
  hard: { bg: "#FFFFFF", text: "#000000", label: "HARD" },
  intermediate: { bg: "#00D2BE", text: "#ffffff", label: "INTER" },
  wet: { bg: "#0090FF", text: "#ffffff", label: "WET" },
};

function matchCompound(input: string) {
  const lower = input.toLowerCase();
  for (const [key, val] of Object.entries(COMPOUND_COLORS)) {
    if (key === lower || key.startsWith(lower) || lower.startsWith(key)) {
      return val;
    }
  }
  return null;
}

const sizeClasses: Record<string, string> = {
  sm: "text-[9px] px-2 py-0.5",
  md: "text-[11px] px-2.5 py-0.5",
  lg: "text-[13px] px-3 py-1",
};

export default function TireCompoundBadge({ compound, size = "md" }: TireCompoundBadgeProps) {
  const match = matchCompound(compound);
  const bg = match?.bg ?? "#6B7280";
  const text = match?.text ?? "#ffffff";
  const label = match?.label ?? compound.toUpperCase();

  return (
    <span
      className={"font-black uppercase tracking-widest inline-flex items-center " + sizeClasses[size]}
      style={{
        fontFamily: "var(--font-display)",
        backgroundColor: bg,
        color: text,
      }}
    >
      {label}
    </span>
  );
}
