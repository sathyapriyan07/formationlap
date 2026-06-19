import { Race, Circuit, RaceResult, Driver, Constructor } from "../types";
import { motion } from "motion/react";
import GridDriverBar from "./GridDriverBar";
import { Layers } from "lucide-react";

interface StartingGridContainerProps {
  race: Race;
  circuit: Circuit | null;
  results: RaceResult[];
  allDrivers: Driver[];
  allTeams: Constructor[];
}

export default function StartingGridContainer({
  race,
  circuit,
  results,
  allDrivers,
  allTeams,
}: StartingGridContainerProps) {
  const gridDrivers = results
    .filter((res) => res.grid && res.grid > 0)
    .sort((a, b) => a.grid - b.grid);

  const polePosition = gridDrivers[0] ?? null;

  if (!gridDrivers.length) {
    return (
      <div
        className="p-6 text-center border"
        style={{ backgroundColor: "#1E1E2A", borderColor: "#38383F", borderRadius: 0 }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Layers className="w-10 h-10 mx-auto mb-3" style={{ color: "#38383F" }} />
          <p
            className="text-base font-black uppercase text-white mb-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Grid Not Set
          </p>
          <p className="text-[12px]" style={{ color: "#67676D" }}>
            Grid slots will be determined during qualifying.
          </p>
        </motion.div>
      </div>
    );
  }

  // Two-column staggered layout: odd positions left, even positions right
  const leftColumn = gridDrivers.filter((_, i) => i % 2 === 0);  // P1, P3, P5...
  const rightColumn = gridDrivers.filter((_, i) => i % 2 !== 0); // P2, P4, P6...

  return (
    <div className="space-y-2">
      {/* Legend */}
      <div
        className="flex items-center justify-between px-4 py-2 mb-4 text-[10px] font-bold uppercase tracking-widest"
        style={{ fontFamily: "var(--font-display)", color: "#67676D", borderBottom: "1px solid #38383F" }}
      >
        <span>Left Row (Odd)</span>
        <span style={{ color: "#E8002D" }}>{race.name}</span>
        <span>Right Row (Even)</span>
      </div>

      {/* Staggered grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
        {Array.from({ length: Math.max(leftColumn.length, rightColumn.length) }).map((_, rowIdx) => {
          const left = leftColumn[rowIdx];
          const right = rightColumn[rowIdx];

          return (
            <div key={rowIdx} className="contents">
              {/* Left position */}
              {left ? (
                <div>
                  <GridDriverBar
                    position={left.grid || rowIdx * 2 + 1}
                    result={left}
                    driver={allDrivers.find((d) => d.id === left.driverId)}
                    team={allTeams.find((c) => c.id === left.constructorId)}
                    index={rowIdx * 2}
                    isPolePosition={polePosition?.id === left.id}
                  />
                </div>
              ) : (
                <div />
              )}

              {/* Right position – offset on larger screens */}
              {right ? (
                <div className="md:mt-8">
                  <GridDriverBar
                    position={right.grid || rowIdx * 2 + 2}
                    result={right}
                    driver={allDrivers.find((d) => d.id === right.driverId)}
                    team={allTeams.find((c) => c.id === right.constructorId)}
                    index={rowIdx * 2 + 1}
                    isPolePosition={false}
                  />
                </div>
              ) : (
                <div />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
