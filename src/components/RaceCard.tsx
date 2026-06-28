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
      <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 bg-f1-red text-white rounded-none font-display">
        <span className="w-1.5 h-1.5 rounded-full bg-white" />
        Next Race
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 bg-bg-elevated text-text-tertiary rounded-none font-display">
        Completed
      </span>
    );
  }
  return (
    <span className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 bg-[#111111] text-text-secondary border border-border rounded-none font-display">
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
      className={`content-rail-item flex-none w-72 group flex flex-col overflow-hidden border border-border bg-[#111111] transition-colors duration-150 hover:border-f1-red ${className}`}
    >
      <div className="relative h-32 overflow-hidden bg-black">
        <img
          src={circuit?.imageUrl || "https://picsum.photos/288/128?grayscale"}
          alt={race.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: isCompleted ? "brightness(0.45) grayscale(0.3)" : "brightness(0.55)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-f1-red text-white rounded-none font-display">
            R{race.round}
          </span>
          <StatusBadge status={race.status} />
        </div>
      </div>

      <div className="flex flex-col flex-grow p-4">
        <p className="text-[10px] font-bold uppercase tracking-widest mb-1.5 text-f1-red font-display">
          {formattedDate}
        </p>

        <h3 className="text-base font-black uppercase text-white leading-tight mb-2 font-display">
          {race.name}
        </h3>

        {circuit && (
          <div className="flex items-center gap-1.5 mb-auto">
            <MapPin className="w-3 h-3 shrink-0 text-text-tertiary" />
            <span className="text-[11px] text-text-tertiary">
              {circuit.locality}, {circuit.country}
            </span>
          </div>
        )}

        {isCompleted && podium && podium.length > 0 ? (
          <div className="mt-4 pt-3 border-t border-border">
            <p className="text-[9px] uppercase tracking-widest font-bold mb-1.5 text-text-tertiary font-display">
              Podium
            </p>
            {["1st", "2nd", "3rd"].map((label, i) => {
              const entry = podium[i];
              return (
                <div key={i} className="flex items-center gap-2 py-0.5">
                  <span
                    className="text-[9px] font-black tabular-nums w-5 shrink-0 text-center font-display"
                    style={{ color: i === 0 ? "var(--color-p1)" : i === 1 ? "var(--color-p2)" : "var(--color-p3)" }}
                  >
                    {label}
                  </span>
                  {entry?.teamLogo && (
                    <img src={entry.teamLogo} alt="" className="w-4 h-4 object-contain shrink-0" />
                  )}
                  <span className="text-[11px] font-bold text-white uppercase tracking-wider truncate font-display">
                    {entry?.code || "\u2014"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 pt-3 flex items-center justify-between border-t border-border">
            <span className="text-[10px] font-bold uppercase tracking-widest text-text-tertiary font-display">
              {race.season} Season
            </span>
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-text-tertiary transition-colors group-hover:text-f1-red">
              View GP
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
