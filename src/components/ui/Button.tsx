import { ReactNode } from "react";

interface ButtonProps {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  children: ReactNode;
}

const variantStyles: Record<string, string> = {
  primary: "bg-f1-red text-white hover:bg-f1-red-dark border-0",
  secondary: "bg-transparent text-text-accent border border-f1-red hover:bg-[rgba(225,6,0,0.08)]",
  ghost: "bg-transparent text-text-secondary hover:text-white border-0",
};

const baseStyle = "font-bold uppercase tracking-widest transition-all duration-150 rounded-none";

const sizeStyles: Record<string, string> = {
  sm: "px-4 py-2 text-[10px]",
  md: "px-6 py-3 text-[11px]",
  lg: "px-8 py-4 text-[12px]",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      className={`${baseStyle} ${variantStyles[variant]} ${sizeStyles[size]} ${isDisabled ? "opacity-40 cursor-not-allowed" : ""} ${className}`}
      disabled={isDisabled}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </span>
      ) : (
        children
      )}
    </button>
  );
}
