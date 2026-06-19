import { useEffect, useState } from "react";
import { db } from "../lib/db";
import { Race, Circuit } from "../types";
import RaceCard from "../components/RaceCard";
import { Calendar, Filter, RefreshCw, Flag } from "lucide-react";

export default function Races() {
  const [races, setRaces] = useState<Race[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "upcoming" | "completed">("all");
  const [selectedSeason, setSelectedSeason] = useState<number>(2026);

  useEffect(() => {
    async function fetchRacesData() {
      try {
        setLoading(true);
        const [loadedRaces, loadedCircuits] = await Promise.all([
          db.getRaces(),
          db.getCircuits()
        ]);
        setRaces(loadedRaces);
        setCircuits(loadedCircuits);
      } catch (err) {
        console.error("Error loading races list:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchRacesData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING GRANDS PRIX DIRECTORIES...</p>
      </div>
    );
  }

  // Filter computations
  const filteredRaces = races.filter((race) => {
    const matchStatus = statusFilter === "all" || race.status === statusFilter;
    const matchSeason = selectedSeason === 0 || race.season === selectedSeason;
    return matchStatus && matchSeason;
  });

  const availableSeasons = Array.from(new Set(races.map((r) => r.season))).sort((a: number, b: number) => b - a);

  return (
    <div id="races-directory-view" className="bg-transparent min-h-screen text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fade-in">
        
        {/* Cinematic Header */}
        <div className="relative rounded-2xl overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 py-10 px-6 md:p-12 mb-10 shadow-xl">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-f1 opacity-5 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center space-x-1 px-3 py-1 bg-f1/10 text-f1 rounded-full font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5 border border-f1/20">
              <Calendar className="w-3.5 h-3.5" />
              <span>Grands Prix Calendar</span>
            </div>
            <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3">
              Race Calendar
            </h1>
            <p className="text-gray-400 text-sm md:text-base font-light leading-relaxed">
              Explore practice schedules, official live grid lineups, fast lap indicators, and podium leaderboards covering Formula 1 seasons.
            </p>
          </div>
        </div>

        {/* Filters Panel bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-xl bg-dark-900 border border-white/5 mb-8 glass shadow-lg">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gray-400 text-xs font-mono uppercase tracking-widest flex items-center mr-2">
              <Filter className="w-3.5 h-3.5 mr-1 text-f1" />
              Filter:
            </span>

            {/* Status filters */}
            <div className="flex bg-black/40 rounded-lg p-1 border border-white/5">
              {(["all", "upcoming", "completed"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium font-mono uppercase tracking-wide transition-all ${
                    statusFilter === status
                      ? "bg-f1 text-white shadow-md font-bold"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Season Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-gray-400 text-xs font-mono uppercase tracking-widest">Season:</span>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(Number(e.target.value))}
              className="bg-black/50 border border-white/10 rounded-lg text-xs font-mono font-bold text-white px-3 py-1.5 focus:outline-none focus:border-f1 transition-colors"
            >
              <option value={0}>All Years</option>
              {availableSeasons.map((season) => (
                <option key={season} value={season}>
                  {season}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Gallery Grid */}
        {filteredRaces.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredRaces.map((race) => {
              const circuitDetails = circuits.find((c) => c.id === race.circuitId);
              return (
                <RaceCard
                  key={race.id}
                  race={race}
                  circuit={circuitDetails}
                />
              );
            })}
          </div>
        ) : (
          <div className="text-center py-24 rounded-2xl bg-dark-900 border border-white/5">
            <Flag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="font-display font-bold text-lg text-white">No Matching Grands Prix</h3>
            <p className="text-gray-500 text-sm mt-1 max-w-sm mx-auto">
              There are no races recorded in the selected season corresponding to the current status filters.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
