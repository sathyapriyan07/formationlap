import { ReactNode } from "react";

interface SectionProps {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function Section({ eyebrow, title, action, children, className = "" }: SectionProps) {
  return (
    <section className={`py-8 md:py-12 ${className}`}>
      <div className="flex items-end justify-between mb-6">
        <div>
          {eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-f1-red mb-1.5">
              {eyebrow}
            </p>
          )}
          <h2 className="text-heading md:text-title font-bold uppercase tracking-tight" style={{ color: "var(--app-text)" }}>
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
