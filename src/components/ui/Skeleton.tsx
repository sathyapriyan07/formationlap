import { type ComponentPropsWithoutRef } from "react";

type DivProps = ComponentPropsWithoutRef<"div">;

export function SkeletonCard({ className, ...props }: DivProps) {
  return (
    <div className={`animate-shimmer rounded-none ${className ?? ""}`} style={{ aspectRatio: "16 / 9" }} {...props} />
  );
}

export function SkeletonRow({ className, ...props }: DivProps) {
  return <div className={`animate-shimmer h-11 ${className ?? ""}`} {...props} />;
}

export function SkeletonHero({ className, ...props }: DivProps) {
  return <div className={`animate-shimmer ${className ?? ""}`} style={{ height: "100svh" }} {...props} />;
}

export function SkeletonText({ className, ...props }: DivProps) {
  return <div className={`animate-shimmer h-4 w-3/4 ${className ?? ""}`} {...props} />;
}
