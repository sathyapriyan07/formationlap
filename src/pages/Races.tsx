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
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "#000000" }}>
        <RefreshCw className="w-8 h-8 text-[#E10600] animate-spin" />
        <p className="text-xs uppercase tracking-widest mt-4" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Loading grands prix...</p>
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
    <div id="races-directory-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Calendar className="w-4 h-4" style={{ color: "#E10600" }} />
            <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
              Grands Prix Calendar
            </span>
          </div>
          <h1 className="font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3" style={{ fontFamily: "var(--font-display)" }}>
            Race Calendar
          </h1>
          <p className="text-sm md:text-base leading-relaxed" style={{ color: "#A1A1AA" }}>
            Explore practice schedules, official live grid lineups, fast lap indicators, and podium leaderboards covering Formula 1 seasons.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 p-4 border border-white/5" style={{ backgroundColor: "#111111" }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-widest flex items-center mr-2" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
              <Filter className="w-3.5 h-3.5 mr-1" style={{ color: "#E10600" }} />
              Filter:
            </span>

            {/* Status filters - flat underline style */}
            <div className="flex gap-0">
              {(["all", "upcoming", "completed"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className="px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: statusFilter === status ? "#ffffff" : "#A1A1AA",
                    borderBottom: statusFilter === status ? "2px solid #E10600" : "2px solid transparent",
                  }}
                  onMouseEnter={(e) => { if (statusFilter !== status) (e.currentTarget as HTMLElement).style.color = "#ffffff"; }}
                  onMouseLeave={(e) => { if (statusFilter !== status) (e.currentTarget as HTMLElement).style.color = "#A1A1AA"; }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Season Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Season:</span>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(Number(e.target.value))}
              className="border border-white/10 text-xs font-bold text-white px-3 py-1.5 focus:outline-none transition-colors"
              style={{ backgroundColor: "#0A0A0A", borderRadius: 0 }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#E10600")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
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

        {/* Race grid */}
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
          <div className="text-center py-24 border border-white/5" style={{ backgroundColor: "#111111" }}>
            <Flag className="w-12 h-12 mx-auto mb-4" style={{ color: "#A1A1AA" }} />
            <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Matching Grands Prix</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto" style={{ color: "#A1A1AA" }}>
              There are no races recorded in the selected season corresponding to the current status filters.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
