import { type ReactNode } from "react";

interface BadgeProps {
  variant: "live" | "upcoming" | "completed" | "sprint" | "default";
  children: ReactNode;
  className?: string;
}

const variants = {
  live: "bg-live text-white",
  upcoming: "bg-upcoming text-white",
  completed: "bg-completed text-white",
  sprint: "bg-sprint text-white",
  default: "bg-bg-elevated text-text-secondary",
};

export default function Badge({ variant, children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] ${variants[variant]} ${className}`}
      style={{ borderRadius: 4 }}
    >
      {variant === "live" && <span className="w-1.5 h-1.5 rounded-full bg-white mr-1.5 animate-pulse" />}
      {children}
    </span>
  );
}
