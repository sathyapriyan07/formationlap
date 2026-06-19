import { Race, Circuit } from "../types";
import { motion } from "motion/react";

interface GridHeaderProps {
  race: Race;
  circuit: Circuit | null;
}

export default function GridHeader({ race, circuit }: GridHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="mb-8"
    >
      <div className="space-y-2">
        {/* Session Label */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-1 bg-f1 rounded-full" />
          <span className="text-[10px] md:text-xs font-mono font-bold uppercase tracking-[0.15em] text-gray-400">
            STARTING GRID
          </span>
        </div>

        {/* Race Name */}
        <h2 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white leading-none mb-3">
          {race.name}
        </h2>

        {/* Race Info */}
        <div className="flex flex-wrap items-center gap-2 md:gap-4 text-xs md:text-sm font-mono uppercase tracking-wider text-gray-300">
          <div className="flex items-center gap-1.5">
            <span className="text-f1 font-bold">●</span>
            <span>
              Round {race.round}
            </span>
          </div>

          <div className="w-1 h-1 bg-gray-600 rounded-full" />

          <div className="flex items-center gap-1.5">
            <span className="text-f1 font-bold">●</span>
            <span>Season {race.season}</span>
          </div>

          {circuit && (
            <>
              <div className="w-1 h-1 bg-gray-600 rounded-full" />
              <div className="flex items-center gap-1.5">
                <span className="text-f1 font-bold">●</span>
                <span>{circuit.name}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
