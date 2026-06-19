import { Link } from "react-router-dom";
import { Race, Circuit } from "../types";
import { MapPin, ChevronRight } from "lucide-react";

interface RaceCardProps {
  race: Race;
  circuit?: Circuit | null;
  className?: string;
}

function StatusBadge({ status, isNext }: { status: Race["status"]; isNext?: boolean }) {
  if (isNext) {
    return (
      <span
        className="f1-live-pulse inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2.5 py-1"
        style={{
          fontFamily: "var(--font-display)",
          backgroundColor: "#E8002D",
          color: "#ffffff",
          borderRadius: 0,
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: "#ffffff" }}
        />
        Next Race
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span
        className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1"
        style={{
          fontFamily: "var(--font-display)",
          backgroundColor: "#38383F",
          color: "#67676D",
          borderRadius: 0,
        }}
      >
        Completed
      </span>
    );
  }
  return (
    <span
      className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1"
      style={{
        fontFamily: "var(--font-display)",
        backgroundColor: "#1E1E2A",
        color: "#C4C4C4",
        border: "1px solid #38383F",
        borderRadius: 0,
      }}
    >
      Upcoming
    </span>
  );
}

export default function RaceCard({ race, circuit, className = "" }: RaceCardProps) {
  const isCompleted = race.status === "completed";
  const formattedDate = new Date(race.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <Link
      to={`/races/${race.id}`}
      className={`content-rail-item flex-none w-72 group flex flex-col overflow-hidden border transition-colors duration-150 ${className}`}
      style={{ borderColor: "#38383F", borderRadius: 0, backgroundColor: "#1E1E2A" }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#E8002D")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#38383F")}
    >
      {/* Header image */}
      <div className="relative h-32 overflow-hidden" style={{ backgroundColor: "#000" }}>
        <img
          src={circuit?.imageUrl || "https://picsum.photos/288/128?grayscale"}
          alt={race.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: isCompleted ? "brightness(0.45) grayscale(0.3)" : "brightness(0.55)" }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9) 15%, transparent 60%)" }}
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span
            className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5"
            style={{
              fontFamily: "var(--font-display)",
              backgroundColor: "#E8002D",
              color: "#ffffff",
              borderRadius: 0,
            }}
          >
            R{race.round}
          </span>
          <StatusBadge status={race.status} />
        </div>
      </div>

      {/* Content – lower-third broadcast style */}
      <div className="flex flex-col flex-grow p-4">
        {/* Date */}
        <p
          className="text-[10px] font-bold uppercase tracking-widest mb-1.5"
          style={{ color: "#E8002D", fontFamily: "var(--font-display)" }}
        >
          {formattedDate}
        </p>

        {/* Race name */}
        <h3
          className="text-base font-black uppercase text-white leading-tight mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {race.name}
        </h3>

        {/* Location */}
        {circuit && (
          <div className="flex items-center gap-1.5 mb-auto">
            <MapPin className="w-3 h-3 shrink-0" style={{ color: "#67676D" }} />
            <span className="text-[11px]" style={{ color: "#67676D" }}>
              {circuit.locality}, {circuit.country}
            </span>
          </div>
        )}

        {/* Season divider + footer */}
        <div
          className="mt-4 pt-3 flex items-center justify-between"
          style={{ borderTop: "1px solid #38383F" }}
        >
          <span
            className="text-[10px] font-bold uppercase tracking-widest"
            style={{ color: "#67676D", fontFamily: "var(--font-display)" }}
          >
            {race.season} Season
          </span>
          <span
            className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors group-hover:text-f1"
            style={{ color: "#67676D" }}
          >
            View GP
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  );
}
