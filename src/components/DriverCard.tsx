import { Link } from "react-router-dom";
import { Driver } from "../types";

interface DriverCardProps {
  driver: Driver;
  teamColor?: string;
  teamName?: string;
  teamLogo?: string;
  active?: boolean;
  className?: string;
}

export default function DriverCard({
  driver,
  teamColor = "#E8002D",
  teamName = "—",
  teamLogo,
  active = true,
  className = "",
}: DriverCardProps) {
  const color = teamColor || "#E8002D";

  return (
    <Link
      to={`/drivers/${driver.id}`}
      className={`content-rail-item flex-none w-60 md:w-64 group block relative overflow-hidden border transition-colors duration-150 ${className}`}
      style={{
        borderColor: "#38383F",
        borderRadius: 0,
        backgroundColor: "#1E1E2A",
        opacity: active ? 1 : 0.5,
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#E8002D")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "#38383F")}
    >
      {/* Team color left border (timing strip) */}
      <div
        className="absolute top-0 left-0 bottom-0 z-10"
        style={{ width: "4px", backgroundColor: color }}
      />

      {/* Driver image */}
      <div className="relative h-64 w-full overflow-hidden" style={{ backgroundColor: "#000" }}>
        <img
          src={driver.bannerUrl || driver.imageUrl || "https://picsum.photos/256/256?grayscale"}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: active ? "brightness(0.85)" : "brightness(0.6) grayscale(0.6)" }}
        />
        {/* Gradient overlay */}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 20%, transparent 60%)" }}
        />

        {!active && (
          <div className="absolute top-3 left-3 z-20">
            <span
              className="text-[9px] font-bold uppercase tracking-widest px-2 py-1"
              style={{
                fontFamily: "var(--font-display)",
                backgroundColor: "rgba(0,0,0,0.7)",
                color: "#8899a6",
                border: "1px solid #38383F",
              }}
            >
              Non-Active
            </span>
          </div>
        )}
      </div>

      {/* Info panel */}
      <div className="pl-6 pr-4 pt-3 pb-4">
        {/* Team logo / name */}
        {teamLogo ? (
          <img src={teamLogo} alt={teamName} className="h-5 mb-1.5 object-contain object-left" />
        ) : (
          <p
            className="text-[10px] font-bold uppercase tracking-widest mb-1"
            style={{ fontFamily: "var(--font-display)", color: "#E8002D" }}
          >
            {teamName}
          </p>
        )}

        {/* Driver name */}
        <div style={{ fontFamily: "var(--font-display)" }}>
          <span className="text-[13px] font-semibold text-white">{driver.givenName} </span>
          <span className="text-base font-black uppercase text-white">{driver.familyName}</span>
        </div>

        {/* Stats row */}
        <div
          className="mt-3 pt-3 grid grid-cols-3 gap-1 text-center"
          style={{ borderTop: "1px solid #38383F" }}
        >
          {[
            { label: "Pts", value: driver.points },
            { label: "Wins", value: driver.wins },
            { label: "Poles", value: driver.poles },
          ].map(({ label, value }) => (
            <div key={label}>
              <p
                className="text-[9px] uppercase tracking-wider"
                style={{ color: "#67676D", fontFamily: "var(--font-display)" }}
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
