import { Race, Circuit } from "../types";
import { motion } from "motion/react";

interface GridHeaderProps {
  race: Race;
  circuit: Circuit | null;
}

export default function GridHeader({ race, circuit }: GridHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mb-6"
    >
      <p className="f1-eyebrow mb-2">Starting Grid</p>
      <h2
        className="text-3xl md:text-5xl font-black uppercase text-white leading-none tracking-tight mb-3"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {race.name}
      </h2>
      <div
        className="flex flex-wrap items-center gap-4 text-[11px] font-bold uppercase tracking-widest"
        style={{ fontFamily: "var(--font-display)", color: "#71717A" }}
      >
        <span>
          <span style={{ color: "#E10600" }}>●</span> Round {race.round}
        </span>
        <span style={{ color: "#1C1C1C" }}>|</span>
        <span>
          <span style={{ color: "#E10600" }}>●</span> {race.season}
        </span>
        {circuit && (
          <>
            <span style={{ color: "#1C1C1C" }}>|</span>
            <span>
              <span style={{ color: "#E10600" }}>●</span> {circuit.name}
            </span>
          </>
        )}
      </div>
    </motion.div>
  );
}
