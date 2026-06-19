import { Driver, Constructor, RaceResult } from "../types";
import { motion } from "motion/react";
import { Link } from "react-router-dom";

// Team color codes as specified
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
  result,
  driver,
  team,
  index,
  isPolePosition,
}: GridDriverBarProps) {
  // Determine team color
  const getTeamColor = (): string => {
    if (!team) return "#FFFFFF";
    const teamId = team.id.toLowerCase();
    
    // Try exact match first
    if (TEAM_COLORS[teamId]) return TEAM_COLORS[teamId];
    
    // Try color code from team
    if (team.colorCode) return team.colorCode;
    
    // Try matching name
    const teamName = team.name.toLowerCase();
    for (const [key, color] of Object.entries(TEAM_COLORS)) {
      if (teamName.includes(key.replace(/_/g, " "))) {
        return color;
      }
    }
    
    return "#FFFFFF";
  };

  const teamColor = getTeamColor();

  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ scale: 1.02 }}
      className="group relative"
    >
      <Link
        to={driver ? `/drivers/${driver.id}` : "#"}
        className="block relative h-[75px] md:h-[85px] overflow-hidden rounded-2xl transition-all duration-300"
      >
        {/* Base colored background */}
        <div
          className="absolute inset-0 opacity-90 group-hover:opacity-100 transition-opacity"
          style={{ backgroundColor: teamColor }}
        />

        {/* Gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/30" />

        {/* Grid pattern subtle texture */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `linear-gradient(0deg, transparent 24%, rgba(255, 255, 255, 0.05) 25%, rgba(255, 255, 255, 0.05) 26%, transparent 27%, transparent 74%, rgba(255, 255, 255, 0.05) 75%, rgba(255, 255, 255, 0.05) 76%, transparent 77%, transparent),
          linear-gradient(90deg, transparent 24%, rgba(255, 255, 255, 0.05) 25%, rgba(255, 255, 255, 0.05) 26%, transparent 27%, transparent 74%, rgba(255, 255, 255, 0.05) 75%, rgba(255, 255, 255, 0.05) 76%, transparent 77%, transparent)`,
          backgroundSize: "50px 50px",
        }} />

        {/* Content container */}
        <div className="relative z-10 h-full flex items-center px-4 md:px-6 gap-3 md:gap-4">
          {/* Position Badge */}
          <div className="shrink-0 flex flex-col items-center justify-center">
            {isPolePosition ? (
              <motion.div
                animate={{ boxShadow: ["0 0 0 0 rgba(249, 192, 3, 0.7)", "0 0 0 10px rgba(249, 192, 3, 0)"] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-10 h-10 rounded-full bg-yellow-400/20 border-2 border-yellow-400 flex items-center justify-center"
              >
                <span className="font-display font-black text-sm text-yellow-300">P</span>
              </motion.div>
            ) : (
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <span className="font-display font-black text-base text-white">{position}</span>
              </div>
            )}
          </div>

          {/* Team Logo (if available) */}
          {team?.logoUrl && (
            <div className="shrink-0 w-10 h-10 flex items-center justify-center overflow-hidden">
              <img
                src={team.logoUrl}
                alt={team.name}
                className="w-8 h-8 object-contain"
              />
            </div>
          )}

          {/* Driver Image - Left side for odd positions */}
          {position % 2 !== 0 && driver?.imageUrlOdd && (
            <div className="shrink-0 -ml-2">
              <img
                src={driver.imageUrlOdd}
                alt={driver.familyName}
                className="h-[85px] md:h-[100px] w-auto object-contain drop-shadow-lg"
              />
            </div>
          )}

          {/* Driver Info - Center */}
          <div className="flex-1 min-w-0 py-2">
            <div className="space-y-1">
              {/* Driver Number */}
              <span className="text-[10px] font-mono font-bold uppercase tracking-[0.1em] text-white/70 block">
                #{driver?.permanentNumber || "0"}
              </span>

              {/* Driver Name - Bold & Uppercase */}
              <div className="font-display">
                {driver ? (
                  <>
                    <span className="text-xs md:text-sm font-bold text-white/90 block leading-tight">
                      {driver.givenName}
                    </span>
                    <span className="text-base md:text-xl font-black uppercase text-white leading-tight tracking-tight block">
                      {driver.familyName}
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-white/50">UNKNOWN DRIVER</span>
                )}
              </div>

              {/* Nationality */}
              {driver?.nationality && (
                <span className="text-[9px] font-mono uppercase text-white/60 block">
                  {driver.nationality}
                </span>
              )}
            </div>
          </div>

          {/* Driver Image - Right side for even positions */}
          {position % 2 === 0 && driver?.imageUrlEven && (
            <div className="shrink-0 -mr-2 self-end">
              <img
                src={driver.imageUrlEven}
                alt={driver.familyName}
                className="h-[85px] md:h-[100px] w-auto object-contain drop-shadow-lg"
              />
            </div>
          )}
        </div>

        {/* Hover glow effect */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${teamColor}20, transparent)`,
            boxShadow: `inset 0 0 20px ${teamColor}40`,
          }}
        />
      </Link>
    </motion.div>
  );
}
