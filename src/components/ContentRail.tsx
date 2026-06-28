import { useRef, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ContentRailProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
  viewAllHref?: string;
}

export default function ContentRail({
  title,
  subtitle,
  eyebrow,
  children,
  viewAllHref,
}: ContentRailProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (containerRef.current) {
      containerRef.current.scrollBy({ left: direction === "left" ? -400 : 400, behavior: "smooth" });
    }
  };

  return (
    <div className="relative w-full py-8 group/rail">
      {/* Section header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 flex items-end justify-between">
        <div>
          {eyebrow && (
            <p className="f1-eyebrow mb-1.5">{eyebrow}</p>
          )}
          <h2
            className="text-xl md:text-2xl font-bold uppercase text-white tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-[12px]" style={{ color: "#71717A" }}>
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Scroll arrows (desktop) */}
          <div className="hidden md:flex items-center gap-2 opacity-0 group-hover/rail:opacity-100 transition-opacity">
            <button
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="p-1.5 border transition-colors"
              style={{
                borderColor: "#1C1C1C",
                color: "#71717A",
                backgroundColor: "#000000",
                borderRadius: 0,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "#E10600";
                (e.currentTarget as HTMLElement).style.color = "#ffffff";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                (e.currentTarget as HTMLElement).style.color = "#71717A";
              }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="p-1.5 border transition-colors"
              style={{
                borderColor: "#1C1C1C",
                color: "#71717A",
                backgroundColor: "#000000",
                borderRadius: 0,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "#E10600";
                (e.currentTarget as HTMLElement).style.color = "#ffffff";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                (e.currentTarget as HTMLElement).style.color = "#71717A";
              }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Section divider */}
      <div className="f1-divider mb-8" />

      {/* Scrollable rail */}
      <div className="w-full">
        <div
          ref={containerRef}
          className="content-rail-scroll flex gap-4 overflow-x-auto pb-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto no-scrollbar"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
