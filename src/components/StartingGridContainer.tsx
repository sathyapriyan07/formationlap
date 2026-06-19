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
  // Get sorted grid drivers
  const gridDrivers = results
    .filter((res) => res.grid && res.grid > 0)
    .sort((a, b) => a.grid - b.grid);

  const polePosition = gridDrivers.length > 0 ? gridDrivers[0] : null;

  if (results.length === 0 || gridDrivers.length === 0) {
    return (
      <div className="rounded-2xl bg-dark-900 border border-white/5 overflow-hidden glass p-4 md:p-6">
        <div className="text-center py-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Layers className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-display font-bold text-lg mb-2">
              GRID UNEARNED
            </p>
            <p className="text-gray-500 text-sm font-mono">
              Grid slots will be determined during Saturday qualifying sessions.
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 gap-6 lg:gap-8">
        {/* Right Grid List */}
        <div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="space-y-2"
          >
            {gridDrivers.map((result, index) => {
              const driver = allDrivers.find((d) => d.id === result.driverId);
              const team = allTeams.find((c) => c.id === result.constructorId);
              const isPole = polePosition?.id === result.id;

              return (
                <GridDriverBar
                  key={result.id}
                  position={result.grid || index + 1}
                  result={result}
                  driver={driver}
                  team={team}
                  index={index}
                  isPolePosition={isPole}
                />
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
