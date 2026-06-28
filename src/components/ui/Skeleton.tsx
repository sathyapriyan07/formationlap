interface SkeletonProps {
  className?: string;
  variant?: "card" | "row" | "hero" | "text";
}

export function SkeletonCard({ className = "" }: SkeletonProps) {
  return (
    <div className={`animate-shimmer rounded-none ${className}`} style={{ aspectRatio: "16 / 9" }} />
  );
}

export function SkeletonRow({ className = "" }: SkeletonProps) {
  return <div className={`animate-shimmer h-11 ${className}`} />;
}

export function SkeletonHero({ className = "" }: SkeletonProps) {
  return <div className={`animate-shimmer ${className}`} style={{ height: "100svh" }} />;
}

export function SkeletonText({ className = "" }: SkeletonProps) {
  return <div className={`animate-shimmer h-4 w-3/4 ${className}`} />;
}
