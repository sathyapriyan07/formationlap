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
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING STANDINGS GRID...</p>
      </div>
    );
  }

  // Filter based on queries
  const filteredDrivers = drivers.filter((d) => {
    const fullName = `${d.givenName} ${d.familyName}`.toLowerCase();
    const matchSearch = fullName.includes(searchQuery.toLowerCase()) || d.nationality.toLowerCase().includes(searchQuery.toLowerCase()) || d.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch;
  });

  return (
    <div id="drivers-directory-view" className="bg-transparent min-h-screen text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fade-in">
        
        {/* Banner Title Header */}
        <div className="relative rounded-2xl overflow-hidden bg-white/5 backdrop-blur-md border border-white/10 py-10 px-6 md:p-12 mb-10 shadow-xl">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-f1 opacity-5 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <div className="inline-flex items-center space-x-1 px-3 py-1 bg-f1/10 text-f1 rounded-full font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5 border border-f1/20">
              <Award className="w-4 h-4" />
              <span>World Championship Standings</span>
            </div>
            <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3 leading-none">
              F1 Driver Grid
            </h1>
            <p className="text-gray-400 text-sm md:text-base font-light leading-relaxed">
              Explore the profile statistics, grand prix win records, podium classifications, and live championship telemetry points of elite Formula 1 drivers.
            </p>
          </div>
        </div>

        {/* Search controls */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 p-4 rounded-xl bg-dark-900 border border-white/5 mb-8 glass shadow-lg">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search driver by name, country status, code (e.g. HAM, VER)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg text-xs font-mono font-medium text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-f1 transition-colors"
            />
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-[10px] text-gray-400 font-mono uppercase tracking-widest">
              Total Grid drivers: {filteredDrivers.length}
            </span>
          </div>
        </div>

        {/* Standings Grid Section */}
        {filteredDrivers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDrivers.map((driver) => {
              const relatedTeamId = getDriverConstructorId(driver.id, results, races);
              const relatedTeam = constructors.find((c) => c.id === relatedTeamId);

              return (
                <div key={driver.id} className="relative group/parent">
                  {/* Standings Badge indicator */}
                  <div className="absolute top-2 left-2 z-20 pointer-events-none font-display font-black text-xs bg-black/80 px-2 py-1 rounded text-white border border-white/10 group-hover/parent:border-f1/30 transition-colors">
                    RANK {drivers.findIndex((d) => d.id === driver.id) + 1}
                  </div>
                  <DriverCard
                    driver={driver}
                    teamColor={relatedTeam?.colorCode}
                    teamName={relatedTeam?.name}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 rounded-2xl bg-dark-900 border border-white/5 shadow-inner">
            <Trophy className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <h3 className="font-display font-bold text-lg text-white">No Drivers Found</h3>
            <p className="text-gray-500 text-sm mt-1">There are no drivers that match your specific query filter.</p>
          </div>
        )}

      </div>
    </div>
  );
}
