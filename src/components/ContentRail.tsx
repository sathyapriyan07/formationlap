import { useRef, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ContentRailProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export default function ContentRail({ title, subtitle, children }: ContentRailProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (containerRef.current) {
      const scrollOffset = direction === "left" ? -400 : 400;
      containerRef.current.scrollBy({ left: scrollOffset, behavior: "smooth" });
    }
  };

  return (
    <div className="relative w-full py-8 group/rail">
      {/* Rail Navigation Titles */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 flex items-end justify-between">
        <div>
          <h2 className="font-display font-semibold text-xl md:text-2xl text-white tracking-tight uppercase">
            {title}
          </h2>
          {subtitle && (
            <p className="text-gray-400 text-xs md:text-sm tracking-wide font-light mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        {/* Action arrow indicators (slide helper on larger layouts) */}
        <div className="hidden md:flex items-center space-x-2">
          <button
            onClick={() => scroll("left")}
            className="p-1.5 rounded-full border border-white/10 bg-dark-900 text-gray-400 hover:text-white hover:bg-white/5 hover:border-white/20 transition-all opacity-0 group-hover/rail:opacity-100"
            aria-label="Scroll Left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-1.5 rounded-full border border-white/10 bg-dark-900 text-gray-400 hover:text-white hover:bg-white/5 hover:border-white/20 transition-all opacity-0 group-hover/rail:opacity-100"
            aria-label="Scroll Right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Outer wrapper to extend padding beyond limits cleanly */}
      <div className="w-full relative">
        <div
          ref={containerRef}
          className="content-rail-scroll flex space-x-5 overflow-x-auto pb-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto no-scrollbar"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
