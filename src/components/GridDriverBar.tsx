import { Driver, Constructor, RaceResult } from "../types";
import { Link } from "react-router-dom";
import { resolveTeamColor } from "../lib/teamColors";

interface GridDriverBarProps {
  position: number;
  result: RaceResult;
  driver: Driver | undefined;
  team: Constructor | undefined;
  index: number;
  isPolePosition: boolean;
}

export default function GridDriverBar({
  position,
  driver,
  team,
  index,
  isPolePosition,
}: GridDriverBarProps) {
  const teamColor = resolveTeamColor(team);

  return (
    <div>
      <Link
        to={driver ? `/drivers/${driver.id}` : "#"}
        className="group flex items-center gap-2 relative overflow-hidden"
        style={{
          height: "44px",
          backgroundColor: "#111111",
          borderLeft: `4px solid ${teamColor}`,
          border: "1px solid #1C1C1C",
          borderLeftWidth: "4px",
          borderLeftColor: teamColor,
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.borderColor = teamColor;
          (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
          (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
        }}
      >
        {/* Subtle team color background wash */}
        <div
          className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]"
          style={{ backgroundColor: teamColor }}
        />

        {/* Spacer */}
        <div className="relative z-10 shrink-0" style={{ width: "16px" }} />

        {/* Team logo */}
        {team?.logoUrl && (
          <div className="relative z-10 shrink-0 w-5 h-5 flex items-center justify-center">
            <img src={team.logoUrl} alt={team.name} className="w-4 h-4 object-contain" />
          </div>
        )}

        {/* Driver info */}
        <div className="relative z-10 flex-1 min-w-0 pr-3">
          {driver ? (
            <>
              <span
                className="text-xs font-black uppercase text-white block leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {driver.familyName}
              </span>
            </>
          ) : (
            <span className="text-sm text-f1-mid">Unknown Driver</span>
          )}
        </div>

        {/* Driver image */}
        {driver?.imageUrlEven && (
          <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "28px", height: "44px" }}>
            <img
              src={driver.imageUrlEven}
              alt={driver.familyName}
              className="w-full h-full object-cover object-top"
            />
          </div>
        )}
      </Link>
    </div>
  );
}
