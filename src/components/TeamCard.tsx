import { Link } from "react-router-dom";
import { Constructor } from "../types";

interface TeamCardProps {
  constructor: Constructor;
  className?: string;
}

export default function TeamCard({ constructor: team, className = "" }: TeamCardProps) {
  const color = team.colorCode || "#E10600";

  return (
    <Link
      to={`/teams/${team.id}`}
      className={`content-rail-item flex-none w-64 md:w-72 group flex flex-col overflow-hidden border relative transition-colors duration-150 ${className}`}
      style={{ borderColor: "#1C1C1C", borderRadius: 0, backgroundColor: "#111111" }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#E10600")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C")}
    >
      {/* Full-height left border stripe (6px team color) */}
      <div
        className="absolute top-0 left-0 bottom-0 z-10"
        style={{ width: "6px", backgroundColor: color }}
      />

      {/* Car banner image */}
      <div className="relative h-40 overflow-hidden" style={{ backgroundColor: "#000" }}>
        <img
          src={team.imageUrl}
          alt={team.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: "brightness(0.75)" }}
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 15%, transparent 60%)" }}
        />

        {/* Nationality badge */}
        <div
          className="absolute top-3 right-3 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5"
          style={{
            fontFamily: "var(--font-display)",
            backgroundColor: "rgba(0,0,0,0.7)",
            color: "#A1A1AA",
            border: "1px solid #1C1C1C",
            borderRadius: 0,
          }}
        >
          {team.nationalityImageUrl && <img src={team.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}{team.nationality}
        </div>
      </div>

      {/* Info panel */}
      <div className="pl-8 pr-4 pt-4 pb-4 flex-grow flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {team.logoUrl && (
              <img src={team.logoUrl} alt={team.name} className="w-6 h-6 object-contain shrink-0" />
            )}
            <h3
              className="text-base font-black uppercase text-white leading-tight tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {team.name}
            </h3>
          </div>
        </div>

        {/* Stats */}
        <div
          className="mt-4 pt-3 grid grid-cols-3 gap-1 text-center"
          style={{ borderTop: "1px solid #1C1C1C" }}
        >
          {[
            { label: "Pts", value: team.points },
            { label: "Wins", value: team.wins },
            { label: "Titles", value: team.championships },
          ].map(({ label, value }) => (
            <div key={label}>
              <p
                className="text-[9px] uppercase tracking-wider"
                style={{ color: "#71717A", fontFamily: "var(--font-display)" }}
              >
                {label}
              </p>
              <p
                className="text-sm font-black tabular-nums text-white mt-0.5"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Link>
  );
}
