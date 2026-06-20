import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import DriverCard from "../components/DriverCard";
import { Award, Compass, Search, Trophy, RefreshCw, Layers } from "lucide-react";

export default function Drivers() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDriversData() {
      try {
        setLoading(true);
        const [loadedDrivers, loadedConstructors, loadedResults, loadedRaces] = await Promise.all([
          db.getDrivers(),
          db.getConstructors(),
          db.getResults(),
          db.getRaces()
        ]);
        setDrivers(loadedDrivers);
        setConstructors(loadedConstructors);
        setResults(loadedResults);
        setRaces(loadedRaces);
      } catch (err) {
        console.error("Error loading drivers:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDriversData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "#14181C" }}>
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs uppercase tracking-widest mt-4" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>Loading drivers...</p>
      </div>
    );
  }

  // Determine current season and active drivers
  const currentSeason = races.length > 0 ? Math.max(...races.map(r => r.season)) : new Date().getFullYear();
  const currentSeasonRaceIds = new Set(races.filter(r => r.season === currentSeason).map(r => r.id));
  const activeDriverIds = new Set(results.filter(r => currentSeasonRaceIds.has(r.raceId)).map(r => r.driverId));

  // Filter based on queries
  const filteredDrivers = drivers
    .filter((d) => {
      const fullName = `${d.givenName} ${d.familyName}`.toLowerCase();
      const matchSearch = fullName.includes(searchQuery.toLowerCase()) || d.nationality.toLowerCase().includes(searchQuery.toLowerCase()) || d.code.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    })
    .sort((a, b) => {
      const aActive = activeDriverIds.has(a.id);
      const bActive = activeDriverIds.has(b.id);
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      return 0;
    });

  return (
    <div id="drivers-directory-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#14181C" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Award className="w-4 h-4" style={{ color: "#E8002D" }} />
            <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>
              World Championship Standings
            </span>
          </div>
          <h1 className="font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3 leading-none" style={{ fontFamily: "var(--font-display)" }}>
            F1 Driver Grid
          </h1>
          <p className="text-sm md:text-base leading-relaxed" style={{ color: "#8899a6" }}>
            Explore the profile statistics, grand prix win records, podium classifications, and live championship telemetry points of elite Formula 1 drivers.
          </p>
        </div>

        {/* Search controls */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 mb-8 p-4 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#8899a6" }} />
            <input
              type="text"
              placeholder="Search driver by name, country status, code (e.g. HAM, VER)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-white/10 text-xs font-medium text-white pl-10 pr-4 py-2.5 focus:outline-none transition-colors"
              style={{ backgroundColor: "#14181C", borderRadius: 0 }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#E8002D")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] uppercase tracking-widest" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>
              Total Grid drivers: {filteredDrivers.length}
            </span>
          </div>
        </div>

        {/* Drivers Grid */}
        {filteredDrivers.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDrivers.map((driver) => {
              const relatedTeamId = getDriverConstructorId(driver.id, results, races);
              const relatedTeam = constructors.find((c) => c.id === relatedTeamId);

              return (
                <div key={driver.id} className="relative group/parent">
                  <DriverCard
                    driver={driver}
                    teamColor={relatedTeam?.colorCode}
                    teamName={relatedTeam?.name}
                    teamLogo={relatedTeam?.logoUrl}
                    active={activeDriverIds.has(driver.id)}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
            <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#8899a6" }} />
            <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Drivers Found</h3>
            <p className="text-sm mt-1" style={{ color: "#8899a6" }}>There are no drivers that match your specific query filter.</p>
          </div>
        )}

      </div>
    </div>
  );
}
