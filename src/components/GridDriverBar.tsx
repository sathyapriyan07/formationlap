import { Driver, Constructor, RaceResult } from "../types";
import { motion } from "motion/react";
import { Link } from "react-router-dom";

const TEAM_COLORS: Record<string, string> = {
  ferrari: "#DC0000",
  mclaren: "#FF8700",
  mercedes: "#00D2BE",
  red_bull: "#3671C6",
  "red bull": "#3671C6",
  aston_martin: "#006F62",
  "aston martin": "#006F62",
  williams: "#005AFF",
  alpine: "#0090FF",
  haas: "#B6BABD",
  racing_bulls: "#2B45D6",
  "racing bulls": "#2B45D6",
  sauber: "#00E701",
  kick_sauber: "#00E701",
};

function resolveTeamColor(team?: Constructor): string {
  if (!team) return "#E8002D";
  if (TEAM_COLORS[team.id.toLowerCase()]) return TEAM_COLORS[team.id.toLowerCase()];
  if (team.colorCode) return team.colorCode;
  const name = team.name.toLowerCase();
  for (const [key, color] of Object.entries(TEAM_COLORS)) {
    if (name.includes(key.replace(/_/g, " "))) return color;
  }
  return "#E8002D";
}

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
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
    >
      <Link
        to={driver ? `/drivers/${driver.id}` : "#"}
        className="group flex items-center gap-3 relative overflow-hidden"
        style={{
          height: "68px",
          backgroundColor: "#1E1E2A",
          borderLeft: `4px solid ${teamColor}`,
          border: "1px solid #38383F",
          borderLeftWidth: "4px",
          borderLeftColor: teamColor,
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.borderColor = teamColor;
          (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
          (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
        }}
      >
        {/* Subtle team color background wash */}
        <div
          className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]"
          style={{ backgroundColor: teamColor }}
        />

        {/* Position */}
        <div
          className="relative z-10 shrink-0 flex items-center justify-center"
          style={{ width: "52px" }}
        >
          {isPolePosition ? (
            <div
              className="flex items-center justify-center text-[11px] font-black"
              style={{
                width: "32px",
                height: "32px",
                backgroundColor: "#fbbf24",
                color: "#000",
                fontFamily: "var(--font-display)",
                borderRadius: 0,
              }}
            >
              P
            </div>
          ) : (
            <span
              className="text-xl font-black text-white tabular-nums"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {position}
            </span>
          )}
        </div>

        {/* Team logo */}
        {team?.logoUrl && (
          <div className="relative z-10 shrink-0 w-8 h-8 flex items-center justify-center">
            <img src={team.logoUrl} alt={team.name} className="w-7 h-7 object-contain" />
          </div>
        )}

        {/* Driver info */}
        <div className="relative z-10 flex-1 min-w-0 pr-3">
          {driver ? (
            <>
              <span
                className="text-[9px] font-bold uppercase tracking-widest block"
                style={{ color: teamColor, fontFamily: "var(--font-display)" }}
              >
                #{driver.permanentNumber} · {driver.code}
              </span>
              <div style={{ fontFamily: "var(--font-display)" }}>
                <span className="text-[11px] font-semibold text-white">{driver.givenName} </span>
                <span className="text-[13px] font-black uppercase text-white leading-tight">
                  {driver.familyName}
                </span>
              </div>
            </>
          ) : (
            <span className="text-sm text-f1-mid">Unknown Driver</span>
          )}
        </div>

        {/* Driver image */}
        {driver?.imageUrlEven && (
          <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
            <img
              src={driver.imageUrlEven}
              alt={driver.familyName}
              className="w-full h-full object-cover object-top"
            />
          </div>
        )}
      </Link>
    </motion.div>
  );
}
