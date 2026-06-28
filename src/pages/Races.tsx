import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Race, Circuit, RaceResult, Driver, Constructor } from "../types";
import { Search, Flag } from "lucide-react";
import PageTransition from "../components/PageTransition";
import PageShell from "../components/ui/PageShell";
import Button from "../components/ui/Button";
import { SkeletonCard } from "../components/ui/Skeleton";

const LOAD_MORE_COUNT = 24;

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getPodiumForRace(raceId: string, results: RaceResult[], drivers: Driver[], constructors: Constructor[]): { position: number; code: string; teamLogo?: string }[] {
  const raceResults = results
    .filter((r) => r.raceId === raceId && r.position <= 3)
    .sort((a, b) => a.position - b.position)
    .slice(0, 3);

  return raceResults.map((r) => {
    const driver = drivers.find((d) => d.id === r.driverId);
    const team = constructors.find((c) => c.id === r.constructorId);
    return {
      position: r.position,
      code: driver?.code || r.driverId.slice(0, 3).toUpperCase(),
      teamLogo: team?.logoUrl,
    };
  });
}

const podiumColors = ["#fbbf24", "#A1A1AA", "#cd7f32"];

export default function Races() {
  const [races, setRaces] = useState<Race[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "upcoming" | "completed">("all");
  const [selectedSeason, setSelectedSeason] = useState<number>(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(LOAD_MORE_COUNT);

  useEffect(() => {
    async function fetchRacesData() {
      try {
        setLoading(true);
        const [loadedRaces, loadedCircuits, loadedResults, loadedDrivers, loadedConstructors] = await Promise.all([
          db.getRaces(),
          db.getCircuits(),
          db.getResults(),
          db.getDrivers(),
          db.getConstructors(),
        ]);
        setRaces(loadedRaces);
        setCircuits(loadedCircuits);
        setResults(loadedResults);
        setDrivers(loadedDrivers);
        setConstructors(loadedConstructors);
      } catch (err) {
        console.error("Error loading races list:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchRacesData();
  }, []);

  const availableSeasons = [...new Set(races.map(r => r.season))].sort((a: number, b: number) => b - a);

  const filteredRaces = races.filter((race) => {
    const matchStatus = statusFilter === "all" || race.status === statusFilter;
    const matchSeason = selectedSeason === 0 || race.season === selectedSeason;
    const nameMatch = race.name.toLowerCase().includes(searchQuery.toLowerCase());
    const circuitMatch = circuits.find(c => c.id === race.circuitId)?.name.toLowerCase().includes(searchQuery.toLowerCase()) || false;
    const matchSearch = !searchQuery || nameMatch || circuitMatch;
    return matchStatus && matchSeason && matchSearch;
  });

  const visibleRaces = filteredRaces.slice(0, visibleCount);
  const hasMore = visibleCount < filteredRaces.length;

  const filterTabs = [
    { key: "all" as const, label: "All Races", count: filteredRaces.length },
    { key: "upcoming" as const, label: "Upcoming", count: races.filter(r => r.status === "upcoming" && (selectedSeason === 0 || r.season === selectedSeason)).length },
    { key: "completed" as const, label: "Completed", count: races.filter(r => r.status === "completed" && (selectedSeason === 0 || r.season === selectedSeason)).length },
  ];

  if (loading) {
    return (
      <PageTransition>
        <PageShell>
          <div className="mb-6">
            <div className="w-48 h-9 rounded-md animate-shimmer mb-3" style={{ backgroundColor: "#1A1A22" }} />
            <div className="w-72 h-4 rounded-md animate-shimmer" style={{ backgroundColor: "#1A1A22" }} />
          </div>
          <div className="w-full h-14 rounded-none animate-shimmer mb-8" style={{ backgroundColor: "#1A1A22" }} />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
            {Array.from({ length: 20 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </PageShell>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <PageShell>

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-none mb-3">
            Races
          </h1>
          <p className="text-sm md:text-base text-text-secondary">
            Explore Formula 1 grands prix from every era.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4 max-w-[480px]">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none text-text-secondary" />
          <input
            type="text"
            placeholder="Search Races"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-14 pl-12 pr-5 text-sm text-white placeholder-white/40 bg-white/5 border border-white/10 backdrop-blur-lg rounded-none outline-none transition-all duration-300 focus:border-f1-red"
          />
        </div>

        {/* Season Selector + Filter Tabs */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <select
            value={selectedSeason}
            onChange={(e) => setSelectedSeason(Number(e.target.value))}
            className="text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer outline-none text-white bg-white/5 border border-white/10 px-4 py-2.5 rounded-none focus:border-f1-red"
          >
            <option value={0}>All Seasons</option>
            {availableSeasons.map((season) => (
              <option key={season} value={season}>
                {season} Season
              </option>
            ))}
          </select>

          {filterTabs.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`relative text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer px-4 py-2.5 rounded-none ${
                statusFilter === key
                  ? "text-white bg-f1-red/15 border border-f1-red/30"
                  : "text-text-secondary bg-white/5 border border-white/10 hover:bg-white/10"
              }`}
            >
              {label}
              <span className="ml-1.5 opacity-60">({count})</span>
            </button>
          ))}
        </div>

        {/* Races Grid */}
        {visibleRaces.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
              {visibleRaces.map((race, idx) => {
                const circuit = circuits.find((c) => c.id === race.circuitId);
                const isCompleted = race.status === "completed";
                const formattedDate = formatDate(race.date);
                const podium = isCompleted ? getPodiumForRace(race.id, results, drivers, constructors) : [];

                return (
                  <motion.div
                    key={race.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.025, ease: "easeOut" }}
                  >
                    <Link
                      to={`/races/${race.id}`}
                      className={`group relative block rounded-none overflow-hidden bg-bg-surface border border-white/10 hover:border-white/15 aspect-[1/1.15] ${isCompleted ? "opacity-55" : ""}`}
                    >
                      {/* Content */}
                      <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                        {/* Top: Round + Status + Date */}
                        <div className="max-w-[70%]">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5 text-white rounded-sm bg-f1-red">
                              R{race.round}
                            </span>
                            {!isCompleted && (
                              <span className="text-[9px] font-bold uppercase tracking-widest text-green-500">
                                ● Upcoming
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-medium text-text-secondary">
                            {formattedDate}
                          </span>
                        </div>

                        {/* Race name + circuit */}
                        <div className="max-w-[70%]">
                          <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-2">
                            {race.name}
                          </span>
                          {circuit && (
                            <span className="block text-[10px] md:text-xs mt-0.5 truncate text-text-secondary">
                              {circuit.locality}, {circuit.country}
                            </span>
                          )}
                        </div>

                        {/* Bottom: Podium for completed races */}
                        {isCompleted && podium.length > 0 && (
                          <div className="border-t border-white/10 pt-2">
                            {podium.map((entry, i) => (
                              <div key={i} className="flex items-center gap-1.5 py-0.5">
                                <span
                                  className="text-[10px] font-black tabular-nums w-4 shrink-0 leading-none"
                                  style={{ color: podiumColors[i] }}
                                >
                                  {i + 1}
                                </span>
                                {entry.teamLogo && (
                                  <img src={entry.teamLogo} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                                )}
                                <span className="text-[11px] font-bold uppercase text-white tracking-wider truncate">
                                  {entry.code}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Circuit image - right side */}
                      {circuit?.imageUrl && (
                        <div className="absolute bottom-0 right-0 w-1/2 h-full z-[5] pointer-events-none opacity-40">
                          <img
                            src={circuit.imageUrl}
                            alt=""
                            className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                            style={{
                              objectFit: "cover",
                              objectPosition: "right center",
                              maskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                              WebkitMaskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                              filter: isCompleted ? "grayscale(0.6)" : "none",
                            }}
                            loading="lazy"
                          />
                        </div>
                      )}
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Load More */}
            {hasMore && (
              <motion.div
                className="flex justify-center mt-10"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_COUNT)}
                >
                  Load More
                </Button>
              </motion.div>
            )}

            {/* Count */}
            <div className="text-center mt-6">
              <span className="text-[10px] uppercase tracking-widest text-text-secondary">
                Showing {visibleRaces.length} of {filteredRaces.length} races
              </span>
            </div>
          </>
        ) : (
          <motion.div
            className="flex flex-col items-center justify-center py-24"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-white/5">
              <Flag className="w-10 h-10 text-text-secondary" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              No races found
            </h3>
            <p className="text-sm text-text-secondary">
              Try another search.
            </p>
          </motion.div>
        )}

      </PageShell>
    </PageTransition>
  );
}
