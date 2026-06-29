import { ReactNode } from "react";

interface PageShellProps {
  children: ReactNode;
  className?: string;
}

export default function PageShell({ children, className = "" }: PageShellProps) {
  return (
    <div className={`min-h-screen pt-0 md:pt-14 pb-16 md:pb-0 ${className}`} style={{ backgroundColor: "var(--app-bg)" }}>
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
        {children}
      </div>
    </div>
  );
}
