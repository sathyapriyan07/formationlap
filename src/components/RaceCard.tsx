import { Link } from "react-router-dom";
import { Race, Circuit } from "../types";
import { MapPin, ChevronRight } from "lucide-react";

interface PodiumEntry {
  code: string;
  teamLogo?: string;
}

interface RaceCardProps {
  race: Race;
  circuit?: Circuit | null;
  podium?: PodiumEntry[];
  className?: string;
}

function StatusBadge({ status, isNext }: { status: Race["status"]; isNext?: boolean }) {
  if (isNext) {
    return (
      <span
        className="f1-live-pulse inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2.5 py-1"
        style={{
          fontFamily: "var(--font-display)",
          backgroundColor: "#E10600",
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
          backgroundColor: "#1C1C1C",
          color: "#71717A",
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
        backgroundColor: "#111111",
        color: "#A1A1AA",
        border: "1px solid #1C1C1C",
        borderRadius: 0,
      }}
    >
      Upcoming
    </span>
  );
}

export default function RaceCard({ race, circuit, podium, className = "" }: RaceCardProps) {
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
      style={{ borderColor: "#1C1C1C", borderRadius: 0, backgroundColor: "#111111" }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#E10600")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C")}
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
              backgroundColor: "#E10600",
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
          style={{ color: "#E10600", fontFamily: "var(--font-display)" }}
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
            <MapPin className="w-3 h-3 shrink-0" style={{ color: "#71717A" }} />
            <span className="text-[11px]" style={{ color: "#71717A" }}>
              {circuit.locality}, {circuit.country}
            </span>
          </div>
        )}

        {/* Podium for completed races */}
        {isCompleted && podium && podium.length > 0 ? (
          <div
            className="mt-4 pt-3"
            style={{ borderTop: "1px solid #1C1C1C" }}
          >
            <p className="text-[9px] uppercase tracking-widest font-bold mb-1.5" style={{ color: "#71717A", fontFamily: "var(--font-display)" }}>
              Podium
            </p>
            {["1st", "2nd", "3rd"].map((label, i) => {
              const entry = podium[i];
              return (
                <div key={i} className="flex items-center gap-2 py-0.5">
                  <span
                    className="text-[9px] font-black tabular-nums w-5 shrink-0 text-center"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: i === 0 ? "#fbbf24" : i === 1 ? "#A1A1AA" : "#cd7f32",
                    }}
                  >
                    {label}
                  </span>
                  {entry?.teamLogo && (
                    <img src={entry.teamLogo} alt="" className="w-4 h-4 object-contain shrink-0" />
                  )}
                  <span className="text-[11px] font-bold text-white uppercase tracking-wider truncate" style={{ fontFamily: "var(--font-display)" }}>
                    {entry?.code || "\u2014"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="mt-4 pt-3 flex items-center justify-between"
            style={{ borderTop: "1px solid #1C1C1C" }}
          >
            <span
              className="text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "#71717A", fontFamily: "var(--font-display)" }}
            >
              {race.season} Season
            </span>
            <span
              className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider transition-colors group-hover:text-f1"
              style={{ color: "#71717A" }}
            >
              View GP
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
