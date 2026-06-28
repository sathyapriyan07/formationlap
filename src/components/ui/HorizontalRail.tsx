import { ReactNode, useRef } from "react";

interface HorizontalRailProps {
  children: ReactNode;
  className?: string;
}

export default function HorizontalRail({ children, className = "" }: HorizontalRailProps) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      <div
        ref={ref}
        className={`content-rail-scroll flex gap-4 overflow-x-auto no-scrollbar pb-2 ${className}`}
      >
        {children}
      </div>
      <div
        className="absolute top-0 right-0 bottom-2 w-16 pointer-events-none"
        style={{
          background: "linear-gradient(to left, var(--app-bg) 0%, transparent 100%)",
        }}
      />
    </div>
  );
}
