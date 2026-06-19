import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult } from "../types";
import { Trophy, RefreshCw, Users, Building2, ChevronDown } from "lucide-react";

export default function Standings() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"drivers" | "constructors">("drivers");
  const [selectedYear, setSelectedYear] = useState<number>(0);

  const years = useMemo(() => {
    const allSeasons: number[] = races.map((r) => r.season);
    const y = [...new Set(allSeasons)].sort((a, b) => b - a);
    return y;
  }, [races]);

  useEffect(() => {
    if (years.length > 0 && selectedYear === 0) {
      setSelectedYear(years[0]);
    }
  }, [years, selectedYear]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [d, c, r, res, spr] = await Promise.all([
          db.getDrivers(),
          db.getConstructors(),
          db.getRaces(),
          db.getResults(),
          db.getSprintResults()
        ]);
        setDrivers(d);
        setConstructors(c);
        setRaces(r);
        setResults(res);
        setSprintResults(spr);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Compute standings for the selected year
  const driverStandings = useMemo(() => {
    if (!selectedYear) return [];
    const yearRaceIds = new Set(races.filter((r) => r.season === selectedYear).map((r) => r.id));
    const yearResults = results.filter((r) => yearRaceIds.has(r.raceId));
    const yearSprints = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
    const allYearResults = [...yearResults, ...yearSprints];

    const map: Record<string, { points: number; wins: number; podiums: number; poles: number }> = {};
    for (const r of allYearResults) {
      if (!map[r.driverId]) map[r.driverId] = { points: 0, wins: 0, podiums: 0, poles: 0 };
      map[r.driverId].points += r.points;
    }
    for (const r of yearResults) {
      if (r.position === 1) map[r.driverId].wins += 1;
      if (r.position >= 1 && r.position <= 3) map[r.driverId].podiums += 1;
      if (Number(r.grid) === 1) map[r.driverId].poles += 1;
    }
    return Object.entries(map)
      .map(([driverId, s]) => ({ driverId, ...s }))
      .sort((a, b) => b.points - a.points)
      .map((entry, idx) => ({ ...entry, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  const constructorStandings = useMemo(() => {
    if (!selectedYear) return [];
    const yearRaceIds = new Set(races.filter((r) => r.season === selectedYear).map((r) => r.id));
    const yearResults = results.filter((r) => yearRaceIds.has(r.raceId));
    const yearSprints = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
    const allYearResults = [...yearResults, ...yearSprints];

    const map: Record<string, { points: number; wins: number; poles: number }> = {};
    for (const r of allYearResults) {
      if (!map[r.constructorId]) map[r.constructorId] = { points: 0, wins: 0, poles: 0 };
      map[r.constructorId].points += r.points;
    }
    for (const r of yearResults) {
      if (r.position === 1) map[r.constructorId].wins += 1;
      if (Number(r.grid) === 1) map[r.constructorId].poles += 1;
    }
    return Object.entries(map)
      .map(([constructorId, s]) => ({ constructorId, ...s }))
      .sort((a, b) => b.points - a.points)
      .map((entry, idx) => ({ ...entry, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  const driverMap: Map<string, Driver> = new Map(drivers.map((d) => [d.id, d]));
  const constructorMap: Map<string, Constructor> = new Map(constructors.map((c) => [c.id, c]));

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING STANDINGS...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-950 min-h-screen text-white pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-f1/10 text-f1 rounded-full font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5">
            <Trophy className="w-4 h-4" />
            <span>Championship Standings</span>
          </div>
          <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2 leading-none">
            Standings
          </h1>
          <p className="text-gray-400 text-sm font-light max-w-lg mt-2">
            Season classification for the FIA Formula One World Championship.
          </p>
        </div>

        {/* Year selector */}
        <div className="flex flex-wrap items-center gap-4 mb-8">
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="appearance-none bg-black/60 border border-white/10 text-white font-mono text-sm font-bold px-4 py-2.5 pr-10 rounded-xl focus:outline-none focus:border-f1/50 cursor-pointer"
            >
              {years.map((y) => (
                <option key={y} value={y}>{y} Season</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>

          <div className="flex space-x-1 bg-black/40 rounded-xl p-1 border border-white/5">
            <button
              onClick={() => setTab("drivers")}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                tab === "drivers" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Drivers</span>
            </button>
            <button
              onClick={() => setTab("constructors")}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                tab === "constructors" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Constructors</span>
            </button>
          </div>
        </div>

        {tab === "drivers" && (
          <div className="rounded-2xl bg-dark-900 border border-white/5 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider">
                    <th className="py-4 px-4 w-12 text-center">Pos</th>
                    <th className="py-4 px-3">Driver</th>
                    <th className="py-4 px-3">Nationality</th>
                    <th className="py-4 px-3 text-center">Wins</th>
                    <th className="py-4 px-3 text-center">Podiums</th>
                    <th className="py-4 px-3 text-center">Poles</th>
                    <th className="py-4 px-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {driverStandings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-gray-500">
                        No driver data for this season.
                      </td>
                    </tr>
                  )}
                  {driverStandings.map((entry, i) => {
                    const dr = driverMap.get(entry.driverId);
                    return (
                      <tr key={entry.driverId} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-4 text-center">
                          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                            i === 0 ? "bg-yellow-500/20 text-yellow-500" :
                            i === 1 ? "bg-gray-400/20 text-gray-300" :
                            i === 2 ? "bg-amber-700/20 text-amber-600" :
                            "text-gray-500"
                          }`}>
                            {entry.position}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          <Link to={`/drivers/${entry.driverId}`} className="flex items-center space-x-3 group">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-dark-950 shrink-0">
                              {dr && <img src={dr.imageUrl} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />}
                            </div>
                            <div>
                              <span className="font-display font-bold text-sm text-white group-hover:text-f1 transition-colors">
                                {dr ? `${dr.givenName} ${dr.familyName}` : entry.driverId}
                              </span>
                              {dr && <span className="block text-[10px] text-gray-500 uppercase tracking-wider">{dr.code}</span>}
                            </div>
                          </Link>
                        </td>
                        <td className="py-4 px-3 text-gray-400">{dr?.nationality || "-"}</td>
                        <td className="py-4 px-3 text-center font-bold text-white">{entry.wins}</td>
                        <td className="py-4 px-3 text-center font-bold text-white">{entry.podiums}</td>
                        <td className="py-4 px-3 text-center font-bold text-white">{entry.poles}</td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-f1 font-black text-sm">{entry.points}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "constructors" && (
          <div className="rounded-2xl bg-dark-900 border border-white/5 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider">
                    <th className="py-4 px-4 w-12 text-center">Pos</th>
                    <th className="py-4 px-3">Constructor</th>
                    <th className="py-4 px-3">Nationality</th>
                    <th className="py-4 px-3 text-center">Wins</th>
                    <th className="py-4 px-3 text-center">Poles</th>
                    <th className="py-4 px-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {constructorStandings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-gray-500">
                        No constructor data for this season.
                      </td>
                    </tr>
                  )}
                  {constructorStandings.map((entry, i) => {
                    const tm = constructorMap.get(entry.constructorId);
                    return (
                      <tr key={entry.constructorId} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-4 text-center">
                          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                            i === 0 ? "bg-yellow-500/20 text-yellow-500" :
                            i === 1 ? "bg-gray-400/20 text-gray-300" :
                            i === 2 ? "bg-amber-700/20 text-amber-600" :
                            "text-gray-500"
                          }`}>
                            {entry.position}
                          </span>
                        </td>
                        <td className="py-4 px-3">
                          <Link to={`/teams/${entry.constructorId}`} className="flex items-center space-x-3 group">
                            <div className="w-8 h-8 rounded-md overflow-hidden shrink-0 flex items-center justify-center bg-black/40">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                            <span className="font-display font-bold text-sm text-white group-hover:text-f1 transition-colors">
                              {tm?.name || entry.constructorId}
                            </span>
                          </Link>
                        </td>
                        <td className="py-4 px-3 text-gray-400">{tm?.nationality || "-"}</td>
                        <td className="py-4 px-3 text-center font-bold text-white">{entry.wins}</td>
                        <td className="py-4 px-3 text-center font-bold text-white">{entry.poles}</td>
                        <td className="py-4 px-4 text-right">
                          <span className="text-f1 font-black text-sm">{entry.points}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
