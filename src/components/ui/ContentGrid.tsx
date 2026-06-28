import { type ReactNode } from "react";

interface ContentGridProps {
  children: ReactNode;
  cols?: 1 | 2 | 3 | 4 | 5;
  className?: string;
}

const colMap: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
};

export default function ContentGrid({ children, cols = 3, className = "" }: ContentGridProps) {
  return (
    <div className={`grid gap-4 ${colMap[cols] || colMap[3]} ${className}`}>
      {children}
    </div>
  );
}
