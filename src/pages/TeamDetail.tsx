import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor, Driver, RaceResult, Race, SprintResult } from "../types";
import { getConstructorDriverIds } from "../lib/teamLinks";
import { Award, Trophy, MapPin, Layers, Clock, Activity, RefreshCw, AlertTriangle, ArrowLeft, Flag, Star } from "lucide-react";

export default function TeamDetail() {
  const { id } = useParams<{ id: string }>();
  const [team, setTeam] = useState<Constructor | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);
  const [driverRecordTab, setDriverRecordTab] = useState<"wins" | "podiums" | "poles" | "points">("wins");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);

  useEffect(() => {
    async function fetchTeamData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedTeam, loadedAllDrivers, loadedResults, loadedAllResults, loadedRaces, loadedSprints] = await Promise.all([
          db.getConstructor(id),
          db.getDrivers(),
          db.getConstructorResults(id),
          db.getResults(),
          db.getRaces(),
          db.getSprintResults()
        ]);

        if (loadedTeam) {
          setTeam(loadedTeam);

          const activeDriverIds = getConstructorDriverIds(loadedTeam.id, loadedAllResults, loadedRaces);
          const activeDrivers = loadedAllDrivers.filter((dr) => activeDriverIds.includes(dr.id));
          setDrivers(activeDrivers);
        }

        setAllDrivers(loadedAllDrivers);
        setResults(loadedResults);
        setSprintResults(loadedSprints);
        setRaces(loadedRaces);

        // Set initial year to latest
        const seasons = [...new Set(loadedRaces.filter((r) => loadedResults.some((res) => res.raceId === r.id)).map((r) => r.season))].sort((a, b) => b - a);
        if (seasons.length > 0 && selectedResultYear === 0) {
          setSelectedResultYear(seasons[0]);
        }
      } catch (err) {
        console.error("Error fetching team classification data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTeamData();
  }, [id]);

  // Driver records for this team (race results + sprint points for this constructor)
  const driverMap: Map<string, Driver> = new Map(allDrivers.map((d) => [d.id, d]));
  const driverStats: Record<string, { wins: number; podiums: number; poles: number; points: number }> = {};
  for (const r of results) {
    if (!driverStats[r.driverId]) driverStats[r.driverId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    driverStats[r.driverId].points += r.points;
    if (r.position === 1) driverStats[r.driverId].wins += 1;
    if (r.position >= 1 && r.position <= 3) driverStats[r.driverId].podiums += 1;
    if (Number(r.grid) === 1) driverStats[r.driverId].poles += 1;
  }
  // Include sprint points for this constructor
  const teamSprintResults = sprintResults.filter((s) => s.constructorId === id);
  for (const s of teamSprintResults) {
    if (!driverStats[s.driverId]) driverStats[s.driverId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    driverStats[s.driverId].points += s.points;
  }
  const winsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.wins - a.wins);
  const podiumsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.podiums - a.podiums);
  const polesRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.poles - a.poles);
  const pointsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.points - a.points);

  // Year-wise result log
  const raceSeasonMap: Map<string, number> = new Map(races.map((r) => [r.id, r.season]));
  const yearVals: number[] = results.map((r) => raceSeasonMap.get(r.raceId)).filter((x): x is number => x != null);
  const resultYears = [...new Set(yearVals)].sort((a, b) => b - a);
  const yearRaceIds = new Set(races.filter((r) => r.season === selectedResultYear).map((r) => r.id));
  const filteredResults = results.filter((r) => yearRaceIds.has(r.raceId));

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">CONNECTING TO FACTORY INTELLIGENCE...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-dark-950 text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 rounded-2xl bg-dark-900 border border-white/5 shadow-2xl">
          <AlertTriangle className="w-12 h-12 text-f1 mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Team Not Found</h1>
          <p className="text-gray-400 text-sm mb-6">The requested constructor factory profile cannot be matched with stored database records.</p>
          <Link to="/teams" className="bg-f1 text-white text-xs font-bold px-6 py-3 rounded-xl uppercase">
            Return to Constructor List
          </Link>
        </div>
      </div>
    );
  }

  const polePositions = results.filter((result) => Number(result.grid) === 1).length;
  const totalPoints = results.reduce((sum, r) => sum + r.points, 0) + teamSprintResults.reduce((sum, s) => sum + s.points, 0);

  return (
    <div id="team-detail-view" className="bg-dark-950 min-h-screen text-white pt-20 pb-20">
      
      {/* Visual Cover Header */}
      <div className="relative w-full h-[35vh] md:h-[50vh] overflow-hidden bg-dark-950 flex items-end">
        <img
          src={team.bannerUrl || team.imageUrl}
          alt={team.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.25] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/45 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-dark-950 to-transparent z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div
              className="relative w-20 h-20 md:w-28 md:h-28 rounded-2xl md:rounded-3xl overflow-hidden border-2 bg-dark-900 shadow-2xl shrink-0 flex items-center justify-center p-3"
              style={{ borderColor: team.colorCode }}
            >
              <img
                src={team.logoUrl || team.imageUrl}
                alt={`${team.name} Logo`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain filter"
              />
            </div>
            
            <div className="text-left">
              <Link to="/teams" className="inline-flex items-center space-x-1 text-[10px] font-mono text-gray-400 hover:text-white mb-2 uppercase tracking-widest">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Factories Directory</span>
              </Link>
              <h1 className="font-display text-2xl md:text-5xl font-black text-white leading-none tracking-tight uppercase">
                {team.name}
              </h1>
              <p className="text-[11px] font-mono tracking-widest text-gray-400 uppercase mt-2.5 flex items-center gap-1.5 font-semibold">
                <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: team.colorCode }} />
                <span>{team.nationality} ORIGINS</span>
                <span className="text-gray-600">•</span>
                <span>Active Rank P{team.position} in Standings</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Stats & Biography */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Engineering classified Stats card */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-xs uppercase text-gray-400 tracking-wider mb-5 pb-2 border-b border-white/5">
              Engineering Hall of Fame
            </h3>

            <div className="grid grid-cols-2 gap-4 text-center font-mono">
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Trophy className="w-5 h-5 text-yellow-500 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Championships</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{team.championships} Titles</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Award className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">All-Time Points</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{totalPoints} Pts</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Activity className="w-5 h-5 text-green-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Grand Prix Wins</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{team.wins} Wins</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center font-mono text-center">
                <Layers className="w-5 h-5 text-blue-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Pole positions</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{polePositions || "-"} Positions</span>
              </div>
            </div>
          </div>

          {/* Active Cockpit drivers display */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-xs uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Active Cockpit Lineup
            </h3>
            
            {drivers.length > 0 ? (
              <div className="space-y-3">
                {drivers.map((dr) => (
                  <Link
                    key={dr.id}
                    to={`/drivers/${dr.id}`}
                    className="flex items-center space-x-3 p-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-left group"
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-white/5 shrink-0 bg-dark-950">
                      <img src={dr.imageUrl} alt={dr.familyName} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-xs text-white group-hover:text-f1 transition-colors leading-none">
                        {dr.givenName} <span className="uppercase text-white font-extrabold">{dr.familyName}</span>
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono mt-1 w-full flex items-center space-x-1.5 leading-none">
                        <span className="bg-f1 text-white text-[8px] font-mono px-1 rounded">#{dr.permanentNumber}</span>
                        <span>{dr.code}</span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-xs font-mono">No active driver lineup mapping found.</p>
            )}
          </div>

          {/* Biography details */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-semibold text-xs uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Engineering Heritage
            </h3>
            <p className="text-xs md:text-sm font-light text-gray-300 leading-relaxed tracking-wide">
              {team.biography}
            </p>
          </div>

        </div>

        {/* Right Column: Driver Records & Results */}
        <div className="lg:col-span-8 space-y-6">

          {/* Driver Records */}
          <div className="p-5 md:p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Driver Records for This Team
            </h3>

            {/* Tab switcher */}
            <div className="flex space-x-1 mb-5 bg-black/30 rounded-xl p-1">
              <button
                onClick={() => setDriverRecordTab("wins")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  driverRecordTab === "wins" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Most Wins</span>
              </button>
              <button
                onClick={() => setDriverRecordTab("podiums")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  driverRecordTab === "podiums" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Most Podiums</span>
              </button>
              <button
                onClick={() => setDriverRecordTab("poles")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  driverRecordTab === "poles" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Most Poles</span>
              </button>
              <button
                onClick={() => setDriverRecordTab("points")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  driverRecordTab === "points" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Most Points</span>
              </button>
            </div>

            {/* Wins */}
            {driverRecordTab === "wins" && (
              <div>
                {winsRanking.filter(([, s]) => s.wins > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {winsRanking.filter(([, s]) => s.wins > 0).slice(0, 10).map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-yellow-500">{stats.wins} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.wins === 1 ? "win" : "wins"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No drivers have won for this team yet.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {driverRecordTab === "podiums" && (
              <div>
                {podiumsRanking.filter(([, s]) => s.podiums > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {podiumsRanking.filter(([, s]) => s.podiums > 0).slice(0, 10).map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-white">{stats.podiums} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.podiums === 1 ? "podium" : "podiums"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No drivers have podiumed for this team yet.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {driverRecordTab === "poles" && (
              <div>
                {polesRanking.filter(([, s]) => s.poles > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {polesRanking.filter(([, s]) => s.poles > 0).slice(0, 10).map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-purple-400">{stats.poles} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.poles === 1 ? "pole" : "poles"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No drivers have taken pole for this team yet.</p>
                )}
              </div>
            )}

            {/* Points */}
            {driverRecordTab === "points" && (
              <div>
                {pointsRanking.filter(([, s]) => s.points > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {pointsRanking.filter(([, s]) => s.points > 0).slice(0, 10).map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-f1">{stats.points} <span className="text-[9px] font-mono text-gray-400 font-normal">pts</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No drivers have scored points for this team yet.</p>
                )}
              </div>
            )}
          </div>

          <div className="p-5 md:p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <h2 className="font-display font-bold text-base text-white uppercase flex items-center gap-2 font-mono">
                <Clock className="w-5 h-5 text-f1" />
                <span>Constructor Results Log</span>
              </h2>
              <div className="flex items-center gap-3">
                {resultYears.length > 1 && (
                  <select
                    value={selectedResultYear}
                    onChange={(e) => setSelectedResultYear(Number(e.target.value))}
                    className="appearance-none bg-black/60 border border-white/10 text-white font-mono text-[10px] font-bold px-2.5 py-1.5 pr-7 rounded-lg focus:outline-none focus:border-f1/50 cursor-pointer"
                  >
                    {resultYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                )}
                <span className="text-[10px] font-mono uppercase bg-f1/10 text-f1 px-2.5 py-0.5 rounded-md font-bold">
                  Chassis Telemetry
                </span>
              </div>
            </div>

            {filteredResults.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider pb-3">
                      <th className="py-3 px-2">Round</th>
                      <th className="py-3 px-3">Grand Prix</th>
                      <th className="py-3 px-3">Driver</th>
                      <th className="py-3 px-2 text-center w-14">Grid</th>
                      <th className="py-3 px-2 text-center w-14 text-f1">Pos</th>
                      <th className="py-3 px-3 text-center">Pts</th>
                      <th className="py-3 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {[...filteredResults].sort((a, b) => {
                      const ra = races.find((r) => r.id === a.raceId);
                      const rb = races.find((r) => r.id === b.raceId);
                      return (ra?.round || 0) - (rb?.round || 0);
                    }).map((res) => {
                      const relatedRace = races.find((r) => r.id === res.raceId);
                      const isWinner = res.position === 1;

                      return (
                        <tr key={res.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-4 px-2 text-gray-400 font-bold">
                            #{relatedRace?.round || "N/A"}
                          </td>
                          <td className="py-4 px-3 font-display">
                            {relatedRace ? (
                              <Link
                                to={`/races/${relatedRace.id}`}
                                className="font-semibold text-white hover:text-f1 transition-all"
                              >
                                {relatedRace.name}
                              </Link>
                            ) : (
                              <span className="text-gray-500">Scheduled Race Run</span>
                            )}
                          </td>
                          <td className="py-4 px-3 font-display">
                            <span className="text-gray-300 font-mono text-xs font-semibold">{res.driverId}</span>
                          </td>
                          <td className="py-4 px-2 text-center text-gray-400">
                            {res.grid}
                          </td>
                          <td className="py-4 px-2 text-center font-bold">
                            <span className={`inline-block px-2 py-0.5 rounded ${
                              isWinner ? "bg-yellow-500/20 text-yellow-500 font-black border border-yellow-500/10"
                              : res.position <= 3 ? "bg-white/10 text-white font-bold"
                              : "text-gray-400"
                            }`}>
                              {res.positionText}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-center text-f1 font-extrabold text-sm">
                            +{res.points}
                          </td>
                          <td className="py-4 px-3 text-right text-gray-500 uppercase tracking-wider text-[10px]">
                            {res.status}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-16">
                <Activity className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <h4 className="text-gray-400 font-medium font-sans">No Constructor points logs saved.</h4>
                <p className="text-gray-500 text-xs mt-1">This constructor has not actively submitted finished points classifications to the database list.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
