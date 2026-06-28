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
  teamColor = "#E10600",
  teamName = "—",
  teamLogo,
  active = true,
  className = "",
}: DriverCardProps) {
  const color = teamColor || "#E10600";

  return (
    <Link
      to={`/drivers/${driver.id}`}
      className={`content-rail-item flex-none w-60 md:w-64 group block relative overflow-hidden border border-border bg-[#111111] transition-colors duration-150 hover:border-f1-red ${className}`}
      style={{ opacity: active ? 1 : 0.5 }}
    >
      <div className="absolute top-0 left-0 bottom-0 z-10" style={{ width: 4, backgroundColor: color }} />

      <div className="relative h-64 w-full overflow-hidden bg-black">
        <img
          src={driver.bannerUrl || driver.imageUrl || "https://picsum.photos/256/256?grayscale"}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: active ? "brightness(0.85)" : "brightness(0.6) grayscale(0.6)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />

        {!active && (
          <div className="absolute top-3 left-3 z-20">
            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 bg-black/70 text-text-secondary border border-border font-display">
              Non-Active
            </span>
          </div>
        )}
      </div>

      <div className="pl-6 pr-4 pt-3 pb-4">
        {teamLogo ? (
          <img src={teamLogo} alt={teamName} className="h-5 mb-1.5 object-contain object-left" />
        ) : (
          <p className="text-[10px] font-bold uppercase tracking-widest mb-1 text-f1-red font-display">
            {teamName}
          </p>
        )}

        <div className="font-display">
          <span className="text-[13px] font-semibold text-white">{driver.givenName} </span>
          <span className="text-base font-black uppercase text-white">{driver.familyName}</span>
        </div>

        <div className="mt-3 pt-3 grid grid-cols-3 gap-1 text-center border-t border-border">
          {[
            { label: "Pts", value: driver.points },
            { label: "Wins", value: driver.wins },
            { label: "Poles", value: driver.poles },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-[9px] uppercase tracking-wider text-text-tertiary font-display">
                {label}
              </p>
              <p className="text-sm font-black tabular-nums text-white mt-0.5 font-display">
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Link>
  );
}
