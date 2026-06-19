import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, RaceResult, Race, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import { Award, Trophy, MapPin, Calendar, Clock, Activity, RefreshCw, AlertTriangle, ArrowLeft, Layers, Flag, Star } from "lucide-react";

export default function DriverDetail() {
  const { id } = useParams<{ id: string }>();
  const [driver, setDriver] = useState<Driver | null>(null);
  const [team, setTeam] = useState<Constructor | null>(null);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamTab, setTeamTab] = useState<"wins" | "podiums" | "poles" | "points">("wins");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);

  useEffect(() => {
    async function fetchDriverData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedDriver, loadedResults, loadedRaces, loadedTeams, loadedAllResults, loadedSprints] = await Promise.all([
          db.getDriver(id),
          db.getDriverResults(id),
          db.getRaces(),
          db.getConstructors(),
          db.getResults(),
          db.getSprintResults()
        ]);

        if (loadedDriver) {
          setDriver(loadedDriver);
          const linkedTeamId = getDriverConstructorId(loadedDriver.id, loadedResults, loadedRaces);
          const foundTeam = loadedTeams.find((c) => c.id === linkedTeamId);
          if (foundTeam) setTeam(foundTeam);
        }

        setResults(loadedResults);
        setAllResults(loadedAllResults);
        setSprintResults(loadedSprints);
        setRaces(loadedRaces);
        setConstructors(loadedTeams);

        const seasons = [...new Set(loadedRaces.filter((r) => loadedResults.some((res) => res.raceId === r.id)).map((r) => r.season))].sort((a, b) => b - a);
        if (seasons.length > 0 && selectedResultYear === 0) {
          setSelectedResultYear(seasons[0]);
        }
      } catch (err) {
        console.error("Error loading driver details dataset:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDriverData();
  }, [id]);

  // Year-wise result log
  const raceSeasonMap: Map<string, number> = new Map(races.map((r) => [r.id, r.season]));
  const yearVals: number[] = results.map((r) => raceSeasonMap.get(r.raceId)).filter((x): x is number => x != null);
  const resultYears = [...new Set(yearVals)].sort((a, b) => b - a);
  const yearRaceIds = new Set(races.filter((r) => r.season === selectedResultYear).map((r) => r.id));
  const filteredResults = results.filter((r) => yearRaceIds.has(r.raceId));

  // Season stats from all results + sprints
  const driverYearRace = allResults.filter((r) => yearRaceIds.has(r.raceId) && r.driverId === id);
  const driverYearSprint = sprintResults.filter((s) => yearRaceIds.has(s.raceId) && s.driverId === id);
  const seasonResults = [...driverYearRace, ...driverYearSprint];
  const seasonPoints = seasonResults.reduce((sum, r) => sum + r.points, 0);
  const seasonWins = driverYearRace.filter((r) => r.position === 1).length;
  const seasonPodiums = driverYearRace.filter((r) => r.position >= 1 && r.position <= 3).length;
  const seasonPoles = driverYearRace.filter((r) => Number(r.grid) === 1).length;
  const seasonRacesEntered = driverYearRace.length;

  // Team-wise stats for this driver (totals stored + current season)
  const teamMap: Map<string, Constructor> = new Map(constructors.map((c) => [c.id, c]));
  const teamStats: Record<string, { wins: number; podiums: number; poles: number; points: number }> = {};
  for (const r of results) {
    if (!teamStats[r.constructorId]) teamStats[r.constructorId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    teamStats[r.constructorId].points += r.points;
    if (r.position === 1) teamStats[r.constructorId].wins += 1;
    if (r.position >= 1 && r.position <= 3) teamStats[r.constructorId].podiums += 1;
    if (Number(r.grid) === 1) teamStats[r.constructorId].poles += 1;
  }
  // Add current season's team stats on top
  const seasonTeamStats: Record<string, { wins: number; podiums: number; poles: number; points: number }> = {};
  for (const r of driverYearRace) {
    if (!seasonTeamStats[r.constructorId]) seasonTeamStats[r.constructorId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    if (r.position === 1) seasonTeamStats[r.constructorId].wins += 1;
    if (r.position >= 1 && r.position <= 3) seasonTeamStats[r.constructorId].podiums += 1;
    if (Number(r.grid) === 1) seasonTeamStats[r.constructorId].poles += 1;
  }
  for (const r of seasonResults) {
    if (!seasonTeamStats[r.constructorId]) seasonTeamStats[r.constructorId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    seasonTeamStats[r.constructorId].points += r.points;
  }
  for (const [cid, s] of Object.entries(seasonTeamStats)) {
    if (!teamStats[cid]) teamStats[cid] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    teamStats[cid].wins += s.wins;
    teamStats[cid].podiums += s.podiums;
    teamStats[cid].poles += s.poles;
    teamStats[cid].points += s.points;
  }
  const winsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.wins - a.wins);
  const podiumsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.podiums - a.podiums);
  const polesRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.poles - a.poles);
  const pointsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points);

  // Career totals = stored + current season (sprint points included in totals)
  const careerPoints = (driver?.points || 0) + seasonPoints;
  const careerWins = (driver?.wins || 0) + seasonWins;
  const careerPodiums = (driver?.podiums || 0) + seasonPodiums;
  const careerPoles = results.filter((r) => Number(r.grid) === 1).length + seasonPoles;
  const careerRaces = results.length + seasonRacesEntered;

  // Active rank based on latest year
  const latestYear = resultYears[0] || 0;
  const latestYearRaceIds = new Set(races.filter((r) => r.season === latestYear).map((r) => r.id));
  const latestYearResults = allResults.filter((r) => latestYearRaceIds.has(r.raceId));
  const latestYearSprints = sprintResults.filter((s) => latestYearRaceIds.has(s.raceId));
  const allLatest = [...latestYearResults, ...latestYearSprints];
  const yearDriverPoints: Record<string, number> = {};
  for (const r of allLatest) {
    yearDriverPoints[r.driverId] = (yearDriverPoints[r.driverId] || 0) + r.points;
  }
  const yearRanking = Object.entries(yearDriverPoints).sort(([, a], [, b]) => b - a);
  const activeRank = yearRanking.findIndex(([did]) => did === id) + 1;

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">GATHERING RACER DATA...</p>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-dark-950 text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 rounded-2xl bg-dark-900 border border-white/5 shadow-2xl">
          <AlertTriangle className="w-12 h-12 text-f1 mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Driver Not Found</h1>
          <p className="text-gray-400 text-sm mb-6">The requested driver profile cannot be matched with stored database records.</p>
          <Link to="/drivers" className="bg-f1 text-white text-xs font-bold px-6 py-3 rounded-xl uppercase">
            Return to Grid
          </Link>
        </div>
      </div>
    );
  }



  return (
    <div id="driver-detail-view" className="bg-dark-950 min-h-screen text-white pt-20 pb-20">
      
      {/* Cinematic Hero Cover Section */}
      <div className="relative w-full h-[40vh] md:h-[55vh] overflow-hidden bg-dark-950 flex items-end">
        <img
          src={driver.bannerUrl || driver.imageUrl}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.3] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/40 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-dark-950 to-transparent z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div className="relative w-24 h-24 md:w-36 md:h-36 rounded-2xl md:rounded-3xl overflow-hidden border-2 border-white/10 shrink-0 bg-dark-900 shadow-2xl">
              <img
                src={driver.imageUrl}
                alt={driver.familyName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            
            <div className="text-left">
              <Link to="/drivers" className="inline-flex items-center space-x-1 text-[10px] font-mono text-gray-400 hover:text-white mb-2 uppercase tracking-widest">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Drivers Directory</span>
              </Link>
              <h1 className="font-display text-2xl md:text-5xl font-extrabold text-white leading-none tracking-tight">
                {driver.givenName}{" "}
                <span className="uppercase text-white font-black block md:inline">{driver.familyName}</span>
              </h1>
              <p className="text-[11px] font-mono tracking-widest text-gray-400 uppercase mt-2.5 flex items-center gap-1.5 font-semibold">
                <span className="bg-f1 text-white text-[9px] font-mono font-black px-1.5 py-0.5 rounded leading-none">#{driver.permanentNumber}</span>
                <span>{driver.code}</span>
                <span className="text-gray-600">•</span>
                <span>{driver.nationality}</span>
              </p>
            </div>
          </div>

          {team && (
            <Link
              to={`/teams/${team.id}`}
              className="px-5 py-3 rounded-xl bg-black/60 border border-white/5 hover:border-white/10 text-xs font-mono font-semibold text-white hover:scale-[1.01] transition-all flex items-center space-x-3 backdrop-blur-md"
            >
              <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: team.colorCode }} />
              <div className="text-left">
                <span className="text-[9px] text-gray-500 block leading-none">ACTIVE DRIVER FOR</span>
                <span className="text-white text-xs font-bold font-display mt-1 block leading-none">{team.name}</span>
              </div>
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Stats Cards and Biography */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Career Stats */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Career Stats <span className="text-[10px] text-gray-500 font-mono font-normal normal-case">(all seasons)</span>
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center font-mono">
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Trophy className="w-5 h-5 text-yellow-500 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Championships</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{driver.championships}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Award className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Points</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPoints}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <span className="text-2xl mb-1">🥇</span>
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Wins</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerWins}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Activity className="w-5 h-5 text-green-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Podiums</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPodiums}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <MapPin className="w-5 h-5 text-purple-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Poles</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPoles}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Calendar className="w-5 h-5 text-blue-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Races</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerRaces}</span>
              </div>
            </div>
          </div>

          {/* Current Season Stats */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              {selectedResultYear} Season Stats
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center font-mono">
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Award className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Points</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPoints}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <span className="text-2xl mb-1">🥇</span>
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Wins</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonWins}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Activity className="w-5 h-5 text-green-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Podiums</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPodiums}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <MapPin className="w-5 h-5 text-purple-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Poles</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPoles}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Calendar className="w-5 h-5 text-blue-400 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Races</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonRacesEntered}</span>
              </div>
            </div>
          </div>

          {/* Biography and Metadata */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-semibold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Athlete Biography
            </h3>
            <p className="text-xs md:text-sm font-light text-gray-300 leading-relaxed tracking-wide">
              {driver.biography}
            </p>

            <div className="mt-6 pt-4 border-t border-white/5 font-mono text-xs text-gray-400 space-y-2.5">
              <div className="flex justify-between">
                <span>Date of Birth:</span>
                <span className="text-white font-medium">{new Date(driver.dateOfBirth).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
              </div>
              <div className="flex justify-between">
                <span>Active Rank:</span>
                <span className="text-f1 font-black">P{activeRank || "-"} in {latestYear} Standings</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Team-wise Performance & Results */}
        <div className="lg:col-span-8 space-y-6">

          {/* Team Wise Performance */}
          <div className="p-5 md:p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Team-Wise Performance
            </h3>

            {/* Tab switcher */}
            <div className="flex space-x-1 mb-5 bg-black/30 rounded-xl p-1">
              <button
                onClick={() => setTeamTab("wins")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  teamTab === "wins" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Wins</span>
              </button>
              <button
                onClick={() => setTeamTab("podiums")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  teamTab === "podiums" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Podiums</span>
              </button>
              <button
                onClick={() => setTeamTab("poles")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  teamTab === "poles" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Poles</span>
              </button>
              <button
                onClick={() => setTeamTab("points")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  teamTab === "points" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Points</span>
              </button>
            </div>

            {/* Wins */}
            {teamTab === "wins" && (
              <div>
                {winsRanking.filter(([, s]) => s.wins > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {winsRanking.filter(([, s]) => s.wins > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-black/40 border border-white/5 shrink-0 flex items-center justify-center p-1.5">
                              {tm && (tm.logoUrl || tm.imageUrl) ? (
                                <img src={tm.logoUrl || tm.imageUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {tm?.name || constructorId}
                              </span>
                              {tm && <span className="text-[9px] text-gray-500 font-mono ml-2">{tm.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-yellow-500">{stats.wins} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.wins === 1 ? "win" : "wins"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No wins recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {teamTab === "podiums" && (
              <div>
                {podiumsRanking.filter(([, s]) => s.podiums > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {podiumsRanking.filter(([, s]) => s.podiums > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-black/40 border border-white/5 shrink-0 flex items-center justify-center p-1.5">
                              {tm && (tm.logoUrl || tm.imageUrl) ? (
                                <img src={tm.logoUrl || tm.imageUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {tm?.name || constructorId}
                              </span>
                              {tm && <span className="text-[9px] text-gray-500 font-mono ml-2">{tm.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-white">{stats.podiums} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.podiums === 1 ? "podium" : "podiums"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No podiums recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {teamTab === "poles" && (
              <div>
                {polesRanking.filter(([, s]) => s.poles > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {polesRanking.filter(([, s]) => s.poles > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-black/40 border border-white/5 shrink-0 flex items-center justify-center p-1.5">
                              {tm && (tm.logoUrl || tm.imageUrl) ? (
                                <img src={tm.logoUrl || tm.imageUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {tm?.name || constructorId}
                              </span>
                              {tm && <span className="text-[9px] text-gray-500 font-mono ml-2">{tm.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-purple-400">{stats.poles} <span className="text-[9px] font-mono text-gray-400 font-normal">{stats.poles === 1 ? "pole" : "poles"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No poles recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Points */}
            {teamTab === "points" && (
              <div>
                {pointsRanking.filter(([, s]) => s.points > 0).length > 0 ? (
                  <div className="space-y-1.5">
                    {pointsRanking.filter(([, s]) => s.points > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-lg overflow-hidden bg-black/40 border border-white/5 shrink-0 flex items-center justify-center p-1.5">
                              {tm && (tm.logoUrl || tm.imageUrl) ? (
                                <img src={tm.logoUrl || tm.imageUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {tm?.name || constructorId}
                              </span>
                              {tm && <span className="text-[9px] text-gray-500 font-mono ml-2">{tm.nationality}</span>}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-f1">{stats.points} <span className="text-[9px] font-mono text-gray-400 font-normal">pts</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No points recorded for this driver.</p>
                )}
              </div>
            )}
          </div>

          <div className="p-5 md:p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <h2 className="font-display font-bold text-lg text-white uppercase flex items-center gap-2">
                <Clock className="w-5 h-5 text-f1" />
                <span>Season Historical Clasifications</span>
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
                  Telemetry Log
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
                      <th className="py-3 px-2 text-center w-14">Grid</th>
                      <th className="py-3 px-2 text-center w-14 text-f1">Pos</th>
                      <th className="py-3 px-3 text-center">Pts</th>
                      <th className="py-3 px-3">Fastest Lap</th>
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
                          <td className="py-4 px-3 text-gray-400">
                            {res.fastestLapTime || "-"}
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
                <h4 className="text-gray-400 font-medium">No results recorded in storage fallback database.</h4>
                <p className="text-gray-500 text-xs mt-1">This athlete has not actively participated in any finalized Grands Prix results records.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
