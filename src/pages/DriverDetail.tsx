import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit as CircuitType, RaceResult, Race, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import { Award, Trophy, MapPin, Calendar, Clock, Activity, RefreshCw, AlertTriangle, ArrowLeft, Layers, Flag, Star, Users, Zap, ChevronDown } from "lucide-react";

export default function DriverDetail() {
  const { id } = useParams<{ id: string }>();
  const [driver, setDriver] = useState<Driver | null>(null);
  const [team, setTeam] = useState<Constructor | null>(null);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [circuits, setCircuits] = useState<CircuitType[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamTab, setTeamTab] = useState<"wins" | "podiums" | "poles" | "points" | "shared" | "onetwo" | "h2h">("wins");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);
  const [resultFilter, setResultFilter] = useState<"career" | "season" | "team">("season");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [bioExpanded, setBioExpanded] = useState(false);
  const [circuitTab, setCircuitTab] = useState<"wins" | "podiums" | "poles" | "favorites" | "heatmap">("wins");
  const [analyticsTab, setAnalyticsTab] = useState<"winsChart" | "podiumsChart" | "champFinishes" | "teamDist">("winsChart");
  const [showAllShared, setShowAllShared] = useState(false);
  const INITIAL_SHARED_ROWS = 5;
  const [showAllOneTwo, setShowAllOneTwo] = useState(false);
  const INITIAL_ONETWO_ROWS = 3;

  useEffect(() => {
    async function fetchDriverData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedDriver, loadedResults, loadedRaces, loadedTeams, loadedAllResults, loadedSprints, loadedCircuits, loadedAllDrivers] = await Promise.all([
          db.getDriver(id),
          db.getDriverResults(id),
          db.getRaces(),
          db.getConstructors(),
          db.getResults(),
          db.getSprintResults(),
          db.getCircuits(),
          db.getDrivers()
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
        setAllDrivers(loadedAllDrivers);
        setCircuits(loadedCircuits);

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
  const filteredResults = (() => {
    if (resultFilter === "career") return results;
    if (resultFilter === "team" && selectedTeamId) return results.filter((r) => r.constructorId === selectedTeamId);
    return results.filter((r) => yearRaceIds.has(r.raceId));
  })();

  const driverTeams = [...new Set(results.map((r) => r.constructorId))].map((cid) => {
    const tm = constructors.find((c) => c.id === cid);
    return { id: cid, name: tm?.name || cid, logoUrl: tm?.logoUrl, colorCode: tm?.colorCode };
  });

  // Season stats from all results + sprints
  const driverYearRace = allResults.filter((r) => yearRaceIds.has(r.raceId) && r.driverId === id);
  const driverYearSprint = sprintResults.filter((s) => yearRaceIds.has(s.raceId) && s.driverId === id);
  const seasonResults = [...driverYearRace, ...driverYearSprint];
  const seasonPoints = seasonResults.reduce((sum, r) => sum + r.points, 0);
  const seasonWins = driverYearRace.filter((r) => r.position === 1).length;
  const seasonPodiums = driverYearRace.filter((r) => r.position >= 1 && r.position <= 3).length;
  const seasonPoles = driverYearRace.filter((r) => Number(r.grid) === 1).length;
  const seasonRacesEntered = driverYearRace.length;
  const seasonFastestLaps = driverYearRace.filter((r) => r.fastestLapRank === 1).length;
  const seasonTop10s = driverYearRace.filter((r) => r.position >= 1 && r.position <= 10).length;
  const seasonBestFinish = driverYearRace
    .filter((r) => r.position < 999)
    .reduce((best, r) => Math.min(best, r.position), 999);

  // All sprint results for this driver (used by both team-wise and career stats)
  const allDriverSprints = sprintResults.filter((s) => s.driverId === id);

  // Team-wise stats for this driver (all race results + all sprint results across all seasons)
  const teamMap: Map<string, Constructor> = new Map(constructors.map((c) => [c.id, c]));
  const teamStats: Record<string, { wins: number; podiums: number; poles: number; points: number }> = {};
  for (const r of results) {
    if (!teamStats[r.constructorId]) teamStats[r.constructorId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    teamStats[r.constructorId].points += r.points;
    if (r.position === 1) teamStats[r.constructorId].wins += 1;
    if (r.position >= 1 && r.position <= 3) teamStats[r.constructorId].podiums += 1;
    if (Number(r.grid) === 1) teamStats[r.constructorId].poles += 1;
  }
  for (const s of allDriverSprints) {
    if (!teamStats[s.constructorId]) teamStats[s.constructorId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    teamStats[s.constructorId].points += s.points;
  }
  const winsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.wins - a.wins);
  const podiumsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.podiums - a.podiums);
  const polesRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.poles - a.poles);
  const pointsRanking = Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points);

  // Shared podiums — teammates on the podium together
  const driverPodiumRaceIds = new Set(results.filter((r) => r.position >= 1 && r.position <= 3).map((r) => r.raceId));
  const sharedPodiumCounts: Record<string, number> = {};
  for (const raceId of driverPodiumRaceIds) {
    const podiumFinishers = allResults.filter((r) => r.raceId === raceId && r.position >= 1 && r.position <= 3);
    for (const pf of podiumFinishers) {
      if (pf.driverId === id) continue;
      sharedPodiumCounts[pf.driverId] = (sharedPodiumCounts[pf.driverId] || 0) + 1;
    }
  }
  const sharedPodiumRanking = Object.entries(sharedPodiumCounts).sort(([, a], [, b]) => b - a);

  // Shared P1/P2 — 1-2 finishes with another driver
  const driverTop2RaceIds = new Set(results.filter((r) => r.position >= 1 && r.position <= 2).map((r) => r.raceId));
  const sharedTop2Counts: Record<string, number> = {};
  for (const raceId of driverTop2RaceIds) {
    const top2 = allResults.filter((r) => r.raceId === raceId && r.position >= 1 && r.position <= 2);
    for (const pf of top2) {
      if (pf.driverId === id) continue;
      sharedTop2Counts[pf.driverId] = (sharedTop2Counts[pf.driverId] || 0) + 1;
    }
  }
  const sharedTop2Ranking = Object.entries(sharedTop2Counts).sort(([, a], [, b]) => b - a);

  // Head-to-head vs teammates (qualifying & race)
  type H2H = { qualifying: { won: number; lost: number }; race: { won: number; lost: number } };
  const teammateH2H: Record<string, H2H> = {};
  for (const r of results) {
    const teammates = allResults.filter(
      (ar) => ar.raceId === r.raceId && ar.constructorId === r.constructorId && ar.driverId !== id
    );
    for (const tm of teammates) {
      if (!teammateH2H[tm.driverId]) {
        teammateH2H[tm.driverId] = { qualifying: { won: 0, lost: 0 }, race: { won: 0, lost: 0 } };
      }
      if (r.grid > 0 && tm.grid > 0) {
        if (r.grid < tm.grid) teammateH2H[tm.driverId].qualifying.won++;
        else if (r.grid > tm.grid) teammateH2H[tm.driverId].qualifying.lost++;
      }
      if (r.position > 0 && r.position < 999 && tm.position > 0 && tm.position < 999) {
        if (r.position < tm.position) teammateH2H[tm.driverId].race.won++;
        else if (r.position > tm.position) teammateH2H[tm.driverId].race.lost++;
      }
    }
  }
  const teammateRanking = Object.entries(teammateH2H).sort((a, b) => {
    const aTotal = a[1].qualifying.won + a[1].race.won;
    const bTotal = b[1].qualifying.won + b[1].race.won;
    return bTotal - aTotal;
  });

  // Team listing — current + previous
  const uniqueTeamIds = [...new Set(results.map((r) => r.constructorId as string))] as string[];
  const teamLastSeason: Record<string, number> = {};
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (season != null && (!teamLastSeason[r.constructorId] || season > teamLastSeason[r.constructorId])) {
      teamLastSeason[r.constructorId] = season;
    }
  }
  const currentTeamId = team?.id || "";
  const previousTeams = uniqueTeamIds
    .filter((tid) => tid !== currentTeamId)
    .sort((a, b) => (teamLastSeason[b] || 0) - (teamLastSeason[a] || 0));

  // Career totals from all results (race + sprint across all seasons)
  const careerPoints = results.reduce((sum, r) => sum + r.points, 0) + allDriverSprints.reduce((sum, s) => sum + s.points, 0);
  const careerWins = results.filter((r) => r.position === 1).length;
  const careerP2 = results.filter((r) => r.position === 2).length;
  const careerP3 = results.filter((r) => r.position === 3).length;
  const careerPodiums = results.filter((r) => r.position >= 1 && r.position <= 3).length;
  const careerPoles = results.filter((r) => Number(r.grid) === 1).length;
  const careerRaces = results.length;
  const bestFinish = Math.min(...results.map((r) => r.position).filter((p) => p > 0), 999);
  const bestFinishDisplay = bestFinish === 999 ? "—" : `P${bestFinish}`;
  const careerDNSs = results.filter((r) =>
    r.positionText === "DNS" || r.status === "DNS" || r.status?.toLowerCase() === "did not start"
  ).length;
  const careerDNFs = results.filter((r) => {
    if (r.positionText === "DNS" || r.status === "DNS" || r.status?.toLowerCase() === "did not start") return false;
    return r.position === 999 || r.positionText === "DNF" || r.positionText === "R";
  }).length;
  const careerFastestLaps = results.filter((r) => r.fastestLapRank === 1).length;
  const careerAvgFinish = (() => {
    const finished = results.filter((r) => r.position < 999 && r.positionText !== "DNS" && r.positionText !== "DNF" && r.positionText !== "R");
    if (finished.length === 0) return 0;
    return Math.round((finished.reduce((sum, r) => sum + r.position, 0) / finished.length) * 10) / 10;
  })();
  const careerWinPct = careerRaces > 0 ? Math.round((careerWins / careerRaces) * 100) : 0;
  const careerPodiumPct = careerRaces > 0 ? Math.round((careerPodiums / careerRaces) * 100) : 0;
  const careerSeasons = new Set(results.map((r) => races.find((rc) => rc.id === r.raceId)?.season).filter(Boolean)).size;
  const careerAvgPointsPerSeason = careerSeasons > 0 ? Math.round((careerPoints / careerSeasons) * 10) / 10 : 0;
  const careerWinsFromPole = results.filter((r) => r.position === 1 && Number(r.grid) === 1).length;
  const careerPoleConversion = careerPoles > 0 ? Math.round((careerWinsFromPole / careerPoles) * 100) : 0;
  const careerWinFromPolePct = careerWins > 0 ? Math.round((careerWinsFromPole / careerWins) * 100) : 0;
  const careerRacesLed = careerWins + results.filter((r) => r.position === 2 && Number(r.grid) <= 2).length + results.filter((r) => r.position === 3 && Number(r.grid) === 1).length;

  const winResults = results.filter((r) => r.position === 1).sort((a, b) => {
    const raceA = races.find((r) => r.id === a.raceId);
    const raceB = races.find((r) => r.id === b.raceId);
    return (raceA?.season || 0) - (raceB?.season || 0) || (raceA?.round || 0) - (raceB?.round || 0);
  });
  const firstWin = winResults.length > 0 ? races.find((r) => r.id === winResults[0].raceId) : null;
  const lastWin = winResults.length > 0 ? races.find((r) => r.id === winResults[winResults.length - 1].raceId) : null;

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

  // Circuit-wise stats
  const raceToCircuitMap: Map<string, string> = new Map(races.map((r) => [r.id, r.circuitId]));
  const circuitMap: Map<string, CircuitType> = new Map(circuits.map((c) => [c.id, c]));
  const circuitStatsMap: Map<string, { starts: number; wins: number; podiums: number; poles: number; points: number; bestFinish: number }> = new Map();
  for (const r of results) {
    const circuitId = raceToCircuitMap.get(r.raceId);
    if (!circuitId) continue;
    if (!circuitStatsMap.has(circuitId)) {
      circuitStatsMap.set(circuitId, { starts: 0, wins: 0, podiums: 0, poles: 0, points: 0, bestFinish: 999 });
    }
    const s = circuitStatsMap.get(circuitId)!;
    s.starts += 1;
    s.points += r.points;
    if (r.position === 1) s.wins += 1;
    if (r.position >= 1 && r.position <= 3) s.podiums += 1;
    if (Number(r.grid) === 1) s.poles += 1;
    if (r.position < s.bestFinish) s.bestFinish = r.position;
  }
  const circuitRecords = [...circuitStatsMap.entries()]
    .map(([circuitId, stats]) => ({ circuitId, circuit: circuitMap.get(circuitId), ...stats }))
    .sort((a, b) => b.starts - a.starts);

  // Season-wise stats (for charts)
  const seasonStatsMap: Map<number, { wins: number; podiums: number; poles: number; points: number }> = new Map();
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (!season) continue;
    if (!seasonStatsMap.has(season)) seasonStatsMap.set(season, { wins: 0, podiums: 0, poles: 0, points: 0 });
    const s = seasonStatsMap.get(season)!;
    s.points += r.points;
    if (r.position === 1) s.wins += 1;
    if (r.position >= 1 && r.position <= 3) s.podiums += 1;
    if (Number(r.grid) === 1) s.poles += 1;
  }
  const seasonStats = [...seasonStatsMap.entries()].sort(([a], [b]) => a - b);

  // Points progression (cumulative over chronological races)
  const resultsWithSeason = results.map((r) => ({ ...r, season: raceSeasonMap.get(r.raceId) || 0 }))
    .filter((r) => r.season > 0)
    .sort((a, b) => a.season - b.season || (races.find((rc) => rc.id === a.raceId)?.round || 0) - (races.find((rc) => rc.id === b.raceId)?.round || 0));
  let cumPoints = 0;
  const pointsProgression = resultsWithSeason.map((r) => {
    cumPoints += r.points;
    const race = races.find((rc) => rc.id === r.raceId);
    return { season: r.season, round: race?.round || 0, raceName: race?.name || "", points: r.points, cumulative: cumPoints };
  });

  // Championship finishes per season
  const seasonFinishes: { season: number; position: number }[] = [];
  const allSeasons = [...new Set(races.map((r) => r.season).filter((s): s is number => s != null))].sort((a, b) => (a as number) - (b as number)) as number[];
  for (const season of allSeasons) {
    const seasonRaceIds = new Set(races.filter((r) => r.season === season).map((r) => r.id));
    const seasonAllResults = allResults.filter((r) => seasonRaceIds.has(r.raceId));
    const seasonSprints = sprintResults.filter((s) => seasonRaceIds.has(s.raceId));
    const seasonCombined = [...seasonAllResults, ...seasonSprints];
    const driverPoints: Record<string, number> = {};
    for (const r of seasonCombined) {
      driverPoints[r.driverId] = (driverPoints[r.driverId] || 0) + r.points;
    }
    const ranking = Object.entries(driverPoints).sort(([, a], [, b]) => b - a);
    const pos = ranking.findIndex(([did]) => did === id) + 1;
    if (pos > 0) seasonFinishes.push({ season, position: pos });
  }

  // Career insights data
  const circuitsWithStarts = circuitRecords.filter((cr) => cr.starts >= 2);
  const bestCircuit = circuitsWithStarts.length > 0 ? circuitsWithStarts.reduce((best, cr) => {
    const rate = cr.starts > 0 ? cr.wins / cr.starts : 0;
    const bestRate = best.starts > 0 ? best.wins / best.starts : 0;
    return rate > bestRate ? cr : best;
  }) : null;
  const worstCircuit = circuitRecords.length > 0 ? circuitRecords.reduce((worst, cr) => {
    const avg = cr.starts > 0 ? cr.bestFinish / cr.starts : 999;
    const worstAvg = worst.starts > 0 ? worst.bestFinish / worst.starts : 999;
    return avg > worstAvg ? cr : worst;
  }) : null;
  const favoriteTeam = Object.entries(teamStats).length > 0 ? Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points)[0] : null;
  const careerPeakSeason = seasonStats.length > 0 ? seasonStats.reduce((peak, curr) => curr[1].wins > peak[1].wins ? curr : peak) : null;
  const consistencyScore = results.length > 0 ? Math.round((results.filter((r) => r.position <= 10 || r.points > 0).length / results.length) * 100) : 0;
  const clutchWins = results.filter((r) => r.position === 1 && r.grid > 3).length;

  // Streak calculations
  const chronologicalResults = results.map((r) => ({ ...r, season: raceSeasonMap.get(r.raceId) || 0 }))
    .filter((r) => r.season > 0)
    .sort((a, b) => a.season - b.season || (races.find((rc) => rc.id === a.raceId)?.round || 0) - (races.find((rc) => rc.id === b.raceId)?.round || 0));
  const longestPodiumStreak = (() => {
    let best = 0, curr = 0;
    for (const r of chronologicalResults) {
      if (r.position >= 1 && r.position <= 3) { curr++; best = Math.max(best, curr); }
      else curr = 0;
    }
    return best;
  })();
  const longestWinStreak = (() => {
    let best = 0, curr = 0;
    for (const r of chronologicalResults) {
      if (r.position === 1) { curr++; best = Math.max(best, curr); }
      else curr = 0;
    }
    return best;
  })();
  const longestPointsStreak = (() => {
    let best = 0, curr = 0;
    for (const r of chronologicalResults) {
      if (r.position <= 10 || r.points > 0) { curr++; best = Math.max(best, curr); }
      else curr = 0;
    }
    return best;
  })();

  // Rival stats
  const rivalCounts: Record<string, number> = {};
  const battleCounts: Record<string, number> = {};
  for (const r of results) {
    const sameRaceDrivers = allResults.filter((ar) => ar.raceId === r.raceId && ar.driverId !== id);
    for (const sr of sameRaceDrivers) {
      rivalCounts[sr.driverId] = (rivalCounts[sr.driverId] || 0) + 1;
      if (r.position > 0 && r.position < 999 && sr.position > 0 && sr.position < 999 && Math.abs(r.position - sr.position) <= 2) {
        battleCounts[sr.driverId] = (battleCounts[sr.driverId] || 0) + 1;
      }
    }
  }
  const rivalRanking = Object.entries(rivalCounts).sort(([, a], [, b]) => b - a);
  const battleRanking = Object.entries(battleCounts).sort(([, a], [, b]) => b - a);
  const mostFrequentRival = rivalRanking.length > 0 ? rivalRanking[0] : null;
  const mostBattles = battleRanking.length > 0 ? battleRanking[0] : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E10600] animate-spin" />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest">Gathering racer data...</p>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-black text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 border border-white/5 bg-[#111111]">
          <AlertTriangle className="w-12 h-12 text-[#E10600] mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Driver Not Found</h1>
          <p className="text-[#A1A1AA] text-sm mb-6">The requested driver profile cannot be matched with stored database records.</p>
          <Link to="/drivers" className="bg-[#E10600] text-white text-xs font-bold px-6 py-3 rounded-sm uppercase">
            Return to Grid
          </Link>
        </div>
      </div>
    );
  }



  return (
    <div id="driver-detail-view" className="bg-black min-h-screen text-white pb-20">
      
      <style>{`
        #driver-detail-view {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        #driver-detail-view::-webkit-scrollbar {
          display: none;
        }
        #driver-detail-view *::-webkit-scrollbar {
          display: none;
        }
        #driver-detail-view * {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
      `}</style>
      
      {/* Cinematic Hero Cover Section */}
      <div className="relative w-full min-h-[70vh] overflow-hidden bg-black flex items-end">
        <img
          src={driver.bannerUrl || driver.imageUrl}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.25] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black to-transparent z-10" />

        {/* Team color accent stripe at bottom */}
        {team && (
          <div className="absolute bottom-0 left-0 right-0 z-10 h-1" style={{ backgroundColor: team.colorCode || "#E10600" }} />
        )}

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="flex items-center space-x-6">
              <div className="relative w-24 h-24 md:w-36 md:h-36 overflow-hidden border-2 border-white/10 shrink-0 bg-[#111111]">
                <img
                  src={driver.imageUrl}
                  alt={driver.familyName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="text-left">
                <Link to="/drivers" className="inline-flex items-center space-x-1 text-[10px] text-[#A1A1AA] hover:text-white mb-2 uppercase tracking-widest">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Drivers Directory</span>
                </Link>
                <h1 className="font-display text-2xl md:text-5xl font-extrabold text-white leading-none tracking-tight">
                  {driver.givenName}{" "}
                  <span className="uppercase text-white font-black block md:inline">{driver.familyName}</span>
                </h1>
                <p className="text-[11px] tracking-widest text-[#A1A1AA] uppercase mt-2.5 flex items-center gap-1.5 font-semibold">
                  <span className="bg-[#E10600] text-white text-[9px] font-black px-1.5 py-0.5 leading-none">#{driver.permanentNumber}</span>
                  <span>{driver.code}</span>
                  <span className="text-[#A1A1AA]">-</span>
                  <span>{driver.nationality}</span>
                </p>
              </div>
            </div>

            {team && (
              <Link
                to={`/teams/${team.id}`}
                className="group flex items-center gap-3 relative overflow-hidden shrink-0"
                style={{
                  height: "68px",
                  backgroundColor: "#111111",
                  border: "1px solid #1C1C1C",
                  borderLeftWidth: "4px",
                  borderLeftColor: team.colorCode || "#E10600",
                }}
                onMouseEnter={(e) => {
                  const c = team.colorCode || "#E10600";
                  (e.currentTarget as HTMLElement).style.borderColor = c;
                  (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                }}
                onMouseLeave={(e) => {
                  const c = team.colorCode || "#E10600";
                  (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                  (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                }}
              >
                <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E10600" }} />
                <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                  <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                    <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-full h-full object-contain" />
                  </div>
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] text-[#A1A1AA] block leading-none uppercase tracking-wider">ACTIVE DRIVER FOR</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest block mt-0.5" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{team.name}</span>
                </div>
              </Link>
            )}
          </div>

          {/* Driver Legacy Panel */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* First / Latest Win */}
            <div className="flex items-center gap-4">
              {firstWin && (
                <div className="bg-black/40 border border-white/5 p-3 flex-1">
                  <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>First Win</p>
                  <Link to={`/races/${firstWin.id}`} className="text-[11px] font-bold text-white hover:text-[#E10600] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                    {firstWin.name}
                  </Link>
                  <p className="text-[9px] text-[#A1A1AA] mt-0.5">{firstWin.season}</p>
                </div>
              )}
              {lastWin && lastWin.id !== firstWin?.id && (
                <div className="bg-black/40 border border-white/5 p-3 flex-1">
                  <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>Latest Win</p>
                  <Link to={`/races/${lastWin.id}`} className="text-[11px] font-bold text-white hover:text-[#E10600] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                    {lastWin.name}
                  </Link>
                  <p className="text-[9px] text-[#A1A1AA] mt-0.5">{lastWin.season}</p>
                </div>
              )}
            </div>

            {/* Career Timeline */}
            {(() => {
              const teamTimeline: { constructorId: string; seasonFrom: number; seasonTo: number }[] = [];
              const seasonTeamMap = new Map<string, number[]>();
              for (const r of results) {
                const season = raceSeasonMap.get(r.raceId);
                if (season == null) continue;
                if (!seasonTeamMap.has(r.constructorId)) seasonTeamMap.set(r.constructorId, []);
                seasonTeamMap.get(r.constructorId)!.push(season);
              }
              for (const [cid, seasons] of seasonTeamMap.entries()) {
                const sorted = [...new Set(seasons)].sort((a, b) => a - b);
                teamTimeline.push({ constructorId: cid, seasonFrom: sorted[0], seasonTo: sorted[sorted.length - 1] });
              }
              teamTimeline.sort((a, b) => a.seasonFrom - b.seasonFrom);

              if (teamTimeline.length === 0) return null;

              return (
                <div className="md:col-span-1">
                  <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Career Timeline</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {teamTimeline.map((entry, idx) => {
                      const tm = constructors.find((c) => c.id === entry.constructorId);
                      const tmColor = tm?.colorCode || "#E10600";
                      const isCurrent = entry.seasonTo >= latestYear;
                      return (
                        <div key={entry.constructorId} className="flex items-center gap-1">
                          {idx > 0 && <span className="text-[#1C1C1C] text-[10px]">→</span>}
                          <Link
                            to={`/teams/${entry.constructorId}`}
                            className="group relative flex items-center gap-1.5 px-2.5 py-1.5 border transition-colors"
                            style={{
                              borderColor: isCurrent ? tmColor : "#1C1C1C",
                              backgroundColor: isCurrent ? `${tmColor}15` : "transparent",
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = tmColor;
                              (e.currentTarget as HTMLElement).style.backgroundColor = `${tmColor}20`;
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = isCurrent ? tmColor : "#1C1C1C";
                              (e.currentTarget as HTMLElement).style.backgroundColor = isCurrent ? `${tmColor}15` : "transparent";
                            }}
                          >
                            {tm?.logoUrl && (
                              <img src={tm.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                            )}
                            <span className="text-[10px] font-bold uppercase text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {tm?.name || entry.constructorId}
                            </span>
                            <span className="text-[8px] text-[#A1A1AA] ml-0.5">
                              {entry.seasonFrom}{entry.seasonTo !== entry.seasonFrom ? `-${entry.seasonTo}` : ""}
                            </span>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Stats Cards and Biography */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Career Stats */}
          <div className="p-5 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Career Stats <span className="text-[10px] text-[#A1A1AA] font-normal normal-case">(all seasons)</span>
            </h3>

            {/* All Career Stats Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody>
                  {[
                    ["Titles", driver.championships],
                    ["Races", careerRaces],
                    ["Wins", careerWins],
                    ["Podiums", careerPodiums],
                    ["Poles", careerPoles],
                    ["Points", careerPoints],
                    ["P2", careerP2],
                    ["P3", careerP3],
                    ["Best Finish", bestFinishDisplay],
                    ["DNS", careerDNSs],
                    ["DNFs", careerDNFs],
                    ["Fastest Laps", careerFastestLaps],
                    ["Avg Finish", `P${careerAvgFinish}`],
                    ["Win %", `${careerWinPct}%`],
                    ["Podium %", `${careerPodiumPct}%`],
                    ["Avg Pts/Season", careerAvgPointsPerSeason],
                    ["Pole Conv %", `${careerPoleConversion}%`],
                    ["Win from Pole %", `${careerWinFromPolePct}%`],
                    ["Races Led (est)", careerRacesLed],
                  ].map(([label, value]) => {
                    const isP1 = (label as string) === "Wins" || (label as string) === "Titles" || (label as string === "Best Finish" && value === "P1");
                    return (
                      <tr key={label as string} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-3 text-[11px] text-[#A1A1AA] uppercase tracking-wider font-semibold">{label as string}</td>
                        <td className={`py-2.5 px-3 text-right text-sm font-black tabular-nums ${isP1 ? "text-[#FFD700]" : "text-white"}`} style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                      </tr>
                    );
                  })}
                  {firstWin && (
                    <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                      <td className="py-2.5 px-3 text-[11px] text-[#A1A1AA] uppercase tracking-wider font-semibold">First Win</td>
                      <td className="py-2.5 px-3 text-right text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                        <Link to={`/races/${firstWin.id}`} className="hover:text-[#E10600] transition-colors">{firstWin.name} <span className="text-[10px] text-[#A1A1AA] font-normal">({firstWin.season})</span></Link>
                      </td>
                    </tr>
                  )}
                  {lastWin && lastWin.id !== firstWin?.id && (
                    <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                      <td className="py-2.5 px-3 text-[11px] text-[#A1A1AA] uppercase tracking-wider font-semibold">Latest Win</td>
                      <td className="py-2.5 px-3 text-right text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                        <Link to={`/races/${lastWin.id}`} className="hover:text-[#E10600] transition-colors">{lastWin.name} <span className="text-[10px] text-[#A1A1AA] font-normal">({lastWin.season})</span></Link>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>

          {/* Current Season Stats */}
          <div className="p-5 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              {selectedResultYear} Season Stats
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody>
                  {[
                    ["Points", seasonPoints],
                    ["Wins", seasonWins],
                    ["Podiums", seasonPodiums],
                    ["Poles", seasonPoles],
                    ["Races", seasonRacesEntered],
                    ["Fastest Laps", seasonFastestLaps],
                    ["Top 10s", seasonTop10s],
                    ["Best Finish", seasonBestFinish < 999 ? `P${seasonBestFinish}` : "-"],
                  ].map(([label, value]) => {
                    const isP1 = (label as string) === "Wins" || (label as string === "Best Finish" && value === "P1");
                    return (
                      <tr key={label as string} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-3 text-[11px] text-[#A1A1AA] uppercase tracking-wider font-semibold">{label as string}</td>
                        <td className={`py-2.5 px-3 text-right text-sm font-black tabular-nums ${isP1 ? "text-[#FFD700]" : "text-white"}`} style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Biography and Metadata */}
          <div className="p-5 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-semibold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Athlete Biography
            </h3>
            <p className="text-xs md:text-sm font-light text-gray-300 leading-relaxed tracking-wide">
              {bioExpanded || driver.biography.length <= 200 ? driver.biography : `${driver.biography.slice(0, 200)}...`}
            </p>
            {driver.biography.length > 200 && (
              <button
                onClick={() => setBioExpanded(!bioExpanded)}
                className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#E10600] hover:text-white transition-colors cursor-pointer"
              >
                {bioExpanded ? "Show Less" : "Read More"}
              </button>
            )}

            <div className="mt-6 pt-4 border-t border-white/5 text-xs text-[#A1A1AA] space-y-2.5">
              <div className="flex justify-between">
                <span>Date of Birth:</span>
                <span className="text-white font-medium">{new Date(driver.dateOfBirth).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
              </div>
              <div className="flex justify-between">
                <span>Active Rank:</span>
                <span className="text-[#E10600] font-black">P{activeRank || "-"} in {latestYear} Standings</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Team-wise Performance & Results */}
        <div className="lg:col-span-8 space-y-6">

          {/* Team Wise Performance */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Team-Wise Performance
            </h3>

            {/* Tab switcher - grid 3 per row */}
            <div className="grid grid-cols-4 border-b border-white/10 mb-5">
              <button
                onClick={() => setTeamTab("wins")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "wins" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Wins</span>
              </button>
              <button
                onClick={() => setTeamTab("podiums")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "podiums" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Podiums</span>
              </button>
              <button
                onClick={() => setTeamTab("poles")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "poles" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Poles</span>
              </button>
              <button
                onClick={() => setTeamTab("points")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "points" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Points</span>
              </button>
              <button
                onClick={() => setTeamTab("shared")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "shared" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Shared</span>
              </button>
              <button
                onClick={() => setTeamTab("onetwo")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "onetwo" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>1-2</span>
              </button>
              <button
                onClick={() => setTeamTab("h2h")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "h2h" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>H2H</span>
              </button>
            </div>

            {(() => {
              if (teamTab === "wins") {
                const data = winsRanking.filter(([, s]) => s.wins > 0);
                if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No wins recorded for this driver.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-right">Wins</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map(([constructorId, stats]) => {
                          const tm = teamMap.get(constructorId);
                          const teamColor = tm?.colorCode || "#E10600";
                          return (
                            <tr key={constructorId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <td className="py-3 px-2">
                                <Link to={`/teams/${constructorId}`} className="flex items-center gap-2 group">
                                  {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: teamColor }} />}
                                  <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: teamColor }}>{tm?.name || constructorId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{stats.wins}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "podiums") {
                const data = podiumsRanking.filter(([, s]) => s.podiums > 0);
                if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No podiums recorded for this driver.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-right">Podiums</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map(([constructorId, stats]) => {
                          const tm = teamMap.get(constructorId);
                          const teamColor = tm?.colorCode || "#E10600";
                          return (
                            <tr key={constructorId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <td className="py-3 px-2">
                                <Link to={`/teams/${constructorId}`} className="flex items-center gap-2 group">
                                  {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: teamColor }} />}
                                  <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: teamColor }}>{tm?.name || constructorId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{stats.podiums}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "poles") {
                const data = polesRanking.filter(([, s]) => s.poles > 0);
                if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No poles recorded for this driver.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-right">Poles</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map(([constructorId, stats]) => {
                          const tm = teamMap.get(constructorId);
                          const teamColor = tm?.colorCode || "#E10600";
                          return (
                            <tr key={constructorId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <td className="py-3 px-2">
                                <Link to={`/teams/${constructorId}`} className="flex items-center gap-2 group">
                                  {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: teamColor }} />}
                                  <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: teamColor }}>{tm?.name || constructorId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{stats.poles}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "points") {
                const data = pointsRanking.filter(([, s]) => s.points > 0);
                if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No points recorded for this driver.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map(([constructorId, stats]) => {
                          const tm = teamMap.get(constructorId);
                          const teamColor = tm?.colorCode || "#E10600";
                          return (
                            <tr key={constructorId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <td className="py-3 px-2">
                                <Link to={`/teams/${constructorId}`} className="flex items-center gap-2 group">
                                  {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: teamColor }} />}
                                  <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: teamColor }}>{tm?.name || constructorId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{stats.points}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "shared") {
                if (sharedPodiumRanking.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No shared podiums recorded.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">#</th>
                          <th className="py-2 px-2 text-left">Driver</th>
                          <th className="py-2 px-2 text-right">Shared</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sharedPodiumRanking.slice(0, showAllShared ? undefined : INITIAL_SHARED_ROWS).map(([driverId, count], idx) => {
                          const dr = allDrivers.find((d) => d.id === driverId);
                          return (
                            <tr key={driverId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                              </td>
                              <td className="py-3 px-2">
                                <Link to={`/drivers/${driverId}`} className="flex items-center gap-2 group">
                                  <span className="text-[12px] font-black uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                    {dr ? dr.familyName : driverId}
                                  </span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{count}</span>
                              </td>
                            </tr>
                          );
                        })}
                        {sharedPodiumRanking.length > INITIAL_SHARED_ROWS && (
                          <tr>
                            <td colSpan={3} className="py-2 text-center">
                              <button
                                onClick={() => setShowAllShared(!showAllShared)}
                                className="flex items-center justify-center gap-1 mx-auto text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                              >
                                {showAllShared ? "Show Less" : `Show All (${sharedPodiumRanking.length})`}
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllShared ? "rotate-180" : ""}`} />
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "onetwo") {
                if (sharedTop2Ranking.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No 1-2 finishes recorded.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">#</th>
                          <th className="py-2 px-2 text-left">Driver</th>
                          <th className="py-2 px-2 text-right">1-2 Finishes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sharedTop2Ranking.slice(0, showAllOneTwo ? undefined : INITIAL_ONETWO_ROWS).map(([driverId, count], idx) => {
                          const dr = allDrivers.find((d) => d.id === driverId);
                          return (
                            <tr key={driverId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                              </td>
                              <td className="py-3 px-2">
                                <Link to={`/drivers/${driverId}`} className="flex items-center gap-2 group">
                                  <span className="text-[12px] font-black uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                    {dr ? dr.familyName : driverId}
                                  </span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{count}</span>
                              </td>
                            </tr>
                          );
                        })}
                        {sharedTop2Ranking.length > INITIAL_ONETWO_ROWS && (
                          <tr>
                            <td colSpan={3} className="py-2 text-center">
                              <button
                                onClick={() => setShowAllOneTwo(!showAllOneTwo)}
                                className="flex items-center justify-center gap-1 mx-auto text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                              >
                                {showAllOneTwo ? "Show Less" : `Show All (${sharedTop2Ranking.length})`}
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllOneTwo ? "rotate-180" : ""}`} />
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              }
              if (teamTab === "h2h") {
                if (teammateRanking.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No teammate head-to-head data available.</p>;
                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[450px]">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-left">Teammate</th>
                          <th className="py-2 px-2 text-center">Quali</th>
                          <th className="py-2 px-2 text-center">Quali %</th>
                          <th className="py-2 px-2 text-center">Race</th>
                          <th className="py-2 px-2 text-center">Race %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teammateRanking.map(([driverId, h2h]) => {
                          const dr = allDrivers.find((d) => d.id === driverId);
                          const sharedConstructorId = allResults.find((ar) => ar.driverId === driverId && results.some((r) => r.raceId === ar.raceId && r.constructorId === ar.constructorId))?.constructorId;
                          const tmTeam = sharedConstructorId ? teamMap.get(sharedConstructorId) : undefined;
                          const teamColor = tmTeam?.colorCode || "#E10600";
                          const qualiTotal = h2h.qualifying.won + h2h.qualifying.lost;
                          const raceTotal = h2h.race.won + h2h.race.lost;
                          const qualiPct = qualiTotal > 0 ? Math.round((h2h.qualifying.won / qualiTotal) * 100) : 0;
                          const racePct = raceTotal > 0 ? Math.round((h2h.race.won / raceTotal) * 100) : 0;
                          return (
                            <tr key={driverId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <td className="py-3 px-2">
                                <div className="flex items-center justify-center w-7 h-7">
                                  {tmTeam?.logoUrl ? (
                                    <img src={tmTeam.logoUrl} alt={tmTeam.name} className="w-5 h-5 object-contain" />
                                  ) : (
                                    <div className="w-5 h-5 rounded-full" style={{ backgroundColor: teamColor }} />
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-2">
                                <Link to={`/drivers/${driverId}`} className="flex items-center gap-2 group">
                                  <span className="text-[12px] font-semibold text-white group-hover:text-[#E10600] transition-colors">
                                    {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                                  </span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-center">
                                <span className="text-[12px] font-bold text-white tabular-nums">{h2h.qualifying.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.qualifying.lost}</span>
                              </td>
                              <td className="py-3 px-2 text-center">
                                <span className="text-[11px] font-mono text-[#A1A1AA]">{qualiPct}%</span>
                              </td>
                              <td className="py-3 px-2 text-center">
                                <span className="text-[12px] font-bold text-[#E10600] tabular-nums">{h2h.race.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.race.lost}</span>
                              </td>
                              <td className="py-3 px-2 text-center">
                                <span className="text-[11px] font-mono text-[#A1A1AA]">{racePct}%</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* Teams */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Teams
            </h3>

            {currentTeamId || previousTeams.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                      <th className="py-2 px-2 text-left">Team</th>
                      <th className="py-2 px-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTeamId && team && (
                      <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${team.colorCode || "#E10600"}` }}>
                        <td className="py-3 px-2">
                          <Link to={`/teams/${team.id}`} className="flex items-center gap-2 group">
                            <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-5 h-5 object-contain shrink-0" />
                            <div className="flex flex-col">
                              <span className="text-[9px] text-[#E10600] uppercase tracking-widest font-bold leading-tight">Current</span>
                              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{team.name}</span>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="text-sm font-black" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{teamStats[team.id]?.points || 0}</span>
                        </td>
                      </tr>
                    )}
                    {previousTeams.map((tid) => {
                      const tm = teamMap.get(tid);
                      const tc = tm?.colorCode || "#E10600";
                      return (
                        <tr key={tid} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors" style={{ borderLeft: `3px solid ${tc}` }}>
                          <td className="py-3 px-2">
                            <Link to={`/teams/${tid}`} className="flex items-center gap-2 group">
                              {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: tc }} />}
                              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: tc, fontFamily: "var(--font-display)" }}>{tm?.name || tid}</span>
                            </Link>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className="text-sm font-black" style={{ color: tc, fontFamily: "var(--font-display)" }}>{teamStats[tid]?.points || 0}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-6">No team data available for this driver.</p>
            )}
          </div>

          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4 mb-6">
              <h2 className="font-display font-bold text-lg text-white uppercase flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#E10600]" />
                <span>Results Log</span>
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Filter Buttons */}
                {(["career", "season", "team"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setResultFilter(mode)}
                    className={`text-[9px] uppercase font-bold tracking-wider px-3 py-1.5 border transition-colors cursor-pointer ${
                      resultFilter === mode
                        ? "bg-[#E10600]/10 text-[#E10600] border-[#E10600]/30"
                        : "bg-black/40 text-[#A1A1AA] border-white/5 hover:border-white/20"
                    }`}
                  >
                    {mode === "career" ? "Career" : mode === "season" ? "Season" : "Team"}
                  </button>
                ))}

                {/* Season dropdown */}
                {resultFilter === "season" && resultYears.length > 1 && (
                  <select
                    value={selectedResultYear}
                    onChange={(e) => setSelectedResultYear(Number(e.target.value))}
                    className="appearance-none bg-black/60 border border-white/10 text-white text-[10px] font-bold px-2.5 py-1.5 pr-7 focus:outline-none focus:border-[#E10600]/50 cursor-pointer"
                  >
                    {resultYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                )}

                {/* Team dropdown */}
                {resultFilter === "team" && driverTeams.length > 1 && (
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="appearance-none bg-black/60 border border-white/10 text-white text-[10px] font-bold px-2.5 py-1.5 pr-7 focus:outline-none focus:border-[#E10600]/50 cursor-pointer"
                  >
                    {driverTeams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {filteredResults.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-[#A1A1AA] uppercase tracking-wider pb-3">
                      <th className="py-3 px-2">Round</th>
                      <th className="py-3 px-3">Grand Prix</th>
                      <th className="py-3 px-2 text-center w-14">Grid</th>
                      <th className="py-3 px-2 text-center w-14 text-[#E10600]">Pos</th>
                      <th className="py-3 px-3 text-center">Pts</th>
                      <th className="py-3 px-3">Fastest Lap</th>
                      <th className="py-3 px-3 text-right">Status</th>
                      <th className="py-3 px-2 text-center w-20">Badges</th>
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
                      const isPodium = res.position >= 1 && res.position <= 3;
                      const isPole = Number(res.grid) === 1;
                      const isFastestLap = Number(res.fastestLapRank) === 1;

                      return (
                        <tr key={res.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-4 px-2 text-[#A1A1AA] font-bold">
                            #{relatedRace?.round || "N/A"}
                          </td>
                          <td className="py-4 px-3 font-display">
                            {relatedRace ? (
                              <Link
                                to={`/races/${relatedRace.id}`}
                                className="font-semibold text-white hover:text-[#E10600] transition-all"
                              >
                                {relatedRace.name}
                              </Link>
                            ) : (
                              <span className="text-[#A1A1AA]">Scheduled Race Run</span>
                            )}
                          </td>
                          <td className="py-4 px-2 text-center text-[#A1A1AA] font-mono">
                            {res.grid}
                          </td>
                          <td className="py-4 px-2 text-center font-bold">
                            <span className={`inline-block px-2 py-0.5 border ${
                              isWinner ? "bg-yellow-500/20 text-yellow-500 font-black border-yellow-500/10"
                              : isPodium ? "bg-white/10 text-white font-bold border-transparent"
                              : "text-[#A1A1AA]"
                            }`}>
                              {res.positionText}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-center text-[#E10600] font-extrabold text-sm">
                            +{res.points}
                          </td>
                          <td className="py-4 px-3 text-[#A1A1AA] font-mono">
                            {res.fastestLapTime || "-"}
                          </td>
                          <td className="py-4 px-3 text-right text-[#A1A1AA] uppercase tracking-wider text-[10px]">
                            {res.status}
                          </td>
                          <td className="py-4 px-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {isPodium && (
                                <span
                                  className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[9px] font-black"
                                  style={{
                                    backgroundColor: res.position === 1 ? "#FFD700" : res.position === 2 ? "#C0C0C0" : "#CD7F32",
                                    color: res.position === 1 ? "#000" : res.position === 2 ? "#000" : "#fff",
                                  }}
                                  title={res.position === 1 ? "Winner" : res.position === 2 ? "P2" : "P3"}
                                >
                                  {res.position === 1 ? "P1" : res.position === 2 ? "P2" : "P3"}
                                </span>
                              )}
                              {isPole && (
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 text-[8px] font-black" title="Pole">
                                  P
                                </span>
                              )}
                              {isFastestLap && (
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E10600]/20 text-[#E10600] text-[7px] font-black" title="Fastest Lap">
                                  FL
                                </span>
                              )}
                            </div>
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
                <h4 className="text-[#A1A1AA] font-medium">No results recorded in storage fallback database.</h4>
                <p className="text-[#A1A1AA] text-xs mt-1">This athlete has not actively participated in any finalized Grands Prix results records.</p>
              </div>
            )}
          </div>

          {/* Circuit Performance */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Performance
            </h3>

            {/* Circuit subtab switcher */}
            <div className="grid grid-cols-5 border-b border-white/10 mb-5">
              <button
                onClick={() => setCircuitTab("wins")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "wins" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                Wins
              </button>
              <button
                onClick={() => setCircuitTab("podiums")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "podiums" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                Podiums
              </button>
              <button
                onClick={() => setCircuitTab("poles")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "poles" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                Poles
              </button>
              <button
                onClick={() => setCircuitTab("favorites")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "favorites" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                Favorites
              </button>
              <button
                onClick={() => setCircuitTab("heatmap")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "heatmap" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                Heatmap
              </button>
            </div>

            {circuitRecords.length > 0 ? (
              <div className="overflow-x-auto">
                {circuitTab === "wins" && (
                  (() => {
                    const data = [...circuitRecords].filter((cr) => cr.wins > 0).sort((a, b) => b.wins - a.wins);
                    if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No wins recorded at any circuit.</p>;
                    return (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-2 px-2 text-left">Circuit</th>
                            <th className="py-2 px-2 text-right">Wins</th>
                            <th className="py-2 px-2 text-right">Best</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.map((cr) => (
                            <tr key={cr.circuitId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <Link to={`/circuits/${cr.circuitId}`} className="flex items-center gap-2 group">
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-[#E10600] transition-colors">{cr.circuit?.name || cr.circuitId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{cr.wins}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-mono text-white">P{cr.bestFinish}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()
                )}

                {circuitTab === "podiums" && (
                  (() => {
                    const data = [...circuitRecords].filter((cr) => cr.podiums > 0).sort((a, b) => b.podiums - a.podiums);
                    if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No podiums recorded at any circuit.</p>;
                    return (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-2 px-2 text-left">Circuit</th>
                            <th className="py-2 px-2 text-right">Podiums</th>
                            <th className="py-2 px-2 text-right">Best</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.map((cr) => (
                            <tr key={cr.circuitId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <Link to={`/circuits/${cr.circuitId}`} className="flex items-center gap-2 group">
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-[#E10600] transition-colors">{cr.circuit?.name || cr.circuitId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{cr.podiums}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-mono text-white">P{cr.bestFinish}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()
                )}

                {circuitTab === "poles" && (
                  (() => {
                    const data = [...circuitRecords].filter((cr) => cr.poles > 0).sort((a, b) => b.poles - a.poles);
                    if (data.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No poles recorded at any circuit.</p>;
                    return (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-2 px-2 text-left">Circuit</th>
                            <th className="py-2 px-2 text-right">Poles</th>
                            <th className="py-2 px-2 text-right">Best</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.map((cr) => (
                            <tr key={cr.circuitId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <Link to={`/circuits/${cr.circuitId}`} className="flex items-center gap-2 group">
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-[#E10600] transition-colors">{cr.circuit?.name || cr.circuitId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{cr.poles}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-mono text-white">P{cr.bestFinish}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()
                )}

                {circuitTab === "favorites" && (
                  (() => {
                    const data = [...circuitRecords].sort((a, b) => b.points - a.points).slice(0, 5);
                    return (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-2 px-2 text-left w-8">#</th>
                            <th className="py-2 px-2 text-left">Circuit</th>
                            <th className="py-2 px-2 text-right">Pts</th>
                            <th className="py-2 px-2 text-right">Wins</th>
                            <th className="py-2 px-2 text-right">Podiums</th>
                            <th className="py-2 px-2 text-right">Best</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.map((cr, idx) => (
                            <tr key={cr.circuitId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                              <td className="py-3 px-2">
                                <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>#{idx + 1}</span>
                              </td>
                              <td className="py-3 px-2">
                                <Link to={`/circuits/${cr.circuitId}`} className="flex items-center gap-2 group">
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-[#E10600] transition-colors">{cr.circuit?.name || cr.circuitId}</span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-black text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{cr.points}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-black text-white">{cr.wins}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-black text-white">{cr.podiums}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-[12px] font-mono text-white">P{cr.bestFinish}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()
                )}

                {/* Track Heatmap */}
                {circuitTab === "heatmap" && (
                  (() => {
                    const data = [...circuitRecords].sort((a, b) => b.points - a.points);
                    const maxPoints = circuitRecords.reduce((m, c) => Math.max(m, c.points), 0);
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                              <th className="py-2 px-2 text-left w-8">#</th>
                              <th className="py-2 px-2 text-left">Circuit</th>
                              <th className="py-2 px-2 text-right">Pts</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.map((cr, idx) => {
                              const intensity = maxPoints > 0 ? cr.points / maxPoints : 0;
                              return (
                                <tr key={cr.circuitId} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                                  <td className="py-3 px-2">
                                    <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                                  </td>
                                  <td className="py-3 px-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] font-bold uppercase tracking-widest text-white">{cr.circuit?.name || cr.circuitId}</span>
                                      <div className="w-12 h-1.5 rounded-full bg-black/40 overflow-hidden shrink-0">
                                        <div className="h-full rounded-full transition-all" style={{ width: `${intensity * 100}%`, backgroundColor: intensity > 0.7 ? "#E10600" : intensity > 0.4 ? "#E88800" : intensity > 0.1 ? "#888" : "#1C1C1C" }} />
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-2 text-right">
                                    <span className="text-[12px] font-black" style={{ color: intensity > 0.7 ? "#E10600" : intensity > 0.4 ? "#E88800" : "#A1A1AA", fontFamily: "var(--font-display)" }}>{cr.points}</span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()
                )}
              </div>
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-6">No circuit records available for this driver.</p>
            )}
          </div>

          {/* Statistics & Charts */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Statistics & Charts
            </h3>

            <div className="grid grid-cols-4 border-b border-white/10 mb-5">
              <button onClick={() => setAnalyticsTab("winsChart")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "winsChart" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"}`}>Wins</button>
              <button onClick={() => setAnalyticsTab("podiumsChart")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "podiumsChart" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"}`}>Podiums</button>
              <button onClick={() => setAnalyticsTab("champFinishes")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "champFinishes" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"}`}>Championship</button>
              <button onClick={() => setAnalyticsTab("teamDist")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "teamDist" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"}`}>Teams</button>
            </div>

            {seasonStats.length > 0 ? (
              <>
                {/* Wins Per Season Chart */}
                {analyticsTab === "winsChart" && (
                  <div>
                    <p className="text-[9px] text-[#A1A1AA] uppercase tracking-widest mb-4">Wins per season</p>
                    <div className="space-y-2">
                      {seasonStats.map(([season, stats]) => {
                        const maxWins = Math.max(...seasonStats.map(([, s]) => s.wins), 1);
                        const pct = (stats.wins / maxWins) * 100;
                        return (
                          <div key={season} className="flex items-center gap-3">
                            <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                            <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                              <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: stats.wins > 0 ? "#E10600" : "#1C1C1C" }} />
                            </div>
                            <span className="text-[11px] font-black text-white w-6 shrink-0 text-left">{stats.wins}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Podiums Per Season Chart */}
                {analyticsTab === "podiumsChart" && (
                  <div>
                    <p className="text-[9px] text-[#A1A1AA] uppercase tracking-widest mb-4">Podiums per season</p>
                    <div className="space-y-2">
                      {seasonStats.map(([season, stats]) => {
                        const maxPodiums = Math.max(...seasonStats.map(([, s]) => s.podiums), 1);
                        const pct = (stats.podiums / maxPodiums) * 100;
                        return (
                          <div key={season} className="flex items-center gap-3">
                            <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                            <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                              <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: stats.podiums > 0 ? "#E10600" : "#1C1C1C" }} />
                            </div>
                            <span className="text-[11px] font-black text-white w-6 shrink-0 text-left">{stats.podiums}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Championship Finishes Timeline */}
                {analyticsTab === "champFinishes" && (
                  <div>
                    <p className="text-[9px] text-[#A1A1AA] uppercase tracking-widest mb-4">Final championship position by season</p>
                    <div className="space-y-2">
                      {seasonFinishes.length > 0 ? (
                        seasonFinishes.map(({ season, position }) => {
                          const champion = position === 1;
                          const top3 = position <= 3;
                          const barColor = champion ? "#E10600" : top3 ? "#888" : "#1C1C1C";
                          const maxPos = Math.max(...seasonFinishes.map((f) => f.position), 1);
                          const pct = ((maxPos - position + 1) / maxPos) * 100;
                          return (
                            <div key={season} className="flex items-center gap-3">
                              <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                              <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                                <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                              </div>
                              <span className="text-[11px] font-black shrink-0 w-8 text-left" style={{ color: champion ? "#E10600" : "#fff" }}>P{position}</span>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[#A1A1AA] text-xs text-center py-6">No championship data available.</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Team Career Distribution */}
                {analyticsTab === "teamDist" && (
                  <div>
                    <p className="text-[9px] text-[#A1A1AA] uppercase tracking-widest mb-4">Career distribution across teams</p>
                    <div className="space-y-2">
                      {Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points).map(([constructorId, stats]) => {
                        const tm = teamMap.get(constructorId);
                        const teamColor = tm?.colorCode || "#E10600";
                        return (
                          <Link
                            key={constructorId}
                            to={`/teams/${constructorId}`}
                            className="group flex items-center gap-3 relative overflow-hidden"
                            style={{ height: "56px", backgroundColor: "#111111", border: "1px solid #1C1C1C", borderLeftWidth: "4px", borderLeftColor: teamColor }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = teamColor; (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor; }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C"; (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor; }}
                          >
                            <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />
                            <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "44px" }}>
                              {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-6 h-6 object-contain" /> : <div className="w-1.5 h-5" style={{ backgroundColor: teamColor }} />}
                            </div>
                            <div className="relative z-10 flex-1 min-w-0 pr-3">
                              <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{tm?.name || constructorId}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] text-[#A1A1AA]">{stats.wins} wins</span>
                                <span className="text-[9px] text-[#A1A1AA]">{stats.podiums} podiums</span>
                                <span className="text-[9px] text-[#A1A1AA]">{stats.poles} poles</span>
                              </div>
                            </div>
                            <div className="relative z-10 shrink-0 pr-4 text-right">
                              <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.points}</span>
                              <span className="text-[9px] text-[#A1A1AA] ml-1">pts</span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-6">No season data available for statistics.</p>
            )}
          </div>

          {/* Career Insights */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Career Insights
            </h3>
            <div className="flex flex-col gap-3">
              {/* Best Circuit */}
              <div className="flex flex-col">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Best Circuit</span>
                {bestCircuit ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{bestCircuit.circuit?.name || bestCircuit.circuitId}</span>
                    <span className="text-[9px] text-[#E10600] font-bold mt-1">{bestCircuit.wins}/{bestCircuit.starts} wins</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#A1A1AA]">--</span>
                )}
              </div>

              {/* Worst Circuit */}
              <div className="flex flex-col">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Worst Circuit</span>
                {worstCircuit ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{worstCircuit.circuit?.name || worstCircuit.circuitId}</span>
                    <span className="text-[9px] text-[#A1A1AA] mt-1">Avg finish P{worstCircuit.starts > 0 ? Math.round(worstCircuit.bestFinish / worstCircuit.starts) : "-"}</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#A1A1AA]">--</span>
                )}
              </div>

              {/* Favorite Team */}
              <div className="flex flex-col">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Favorite Team</span>
                {favoriteTeam ? (
                  <>{(() => { const tm = teamMap.get(favoriteTeam[0]); return (
                    <div className="flex items-center gap-2 mt-1">
                      {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-6 h-6 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: tm?.colorCode || "#E10600" }} />}
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{tm?.name || favoriteTeam[0]}</span>
                        <span className="text-[9px] text-[#E10600] font-bold mt-0.5">{favoriteTeam[1].points} pts</span>
                      </div>
                    </div>
                  ); })()}</>
                ) : (
                  <span className="text-[10px] text-[#A1A1AA]">--</span>
                )}
              </div>

              {/* Career Peak Season */}
              <div className="flex flex-col">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Peak Season</span>
                {careerPeakSeason ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{careerPeakSeason[0]}</span>
                    <span className="text-[9px] text-[#E10600] font-bold mt-1">{careerPeakSeason[1].wins} wins</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#A1A1AA]">--</span>
                )}
              </div>

              {/* Points by Team */}
              <div className="flex flex-col col-span-2 sm:col-span-1">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Points by Team</span>
                <div className="flex-1 flex flex-col gap-1 mt-1">
                  {Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points).slice(0, 3).map(([tid, stats]) => {
                    const tm = teamMap.get(tid);
                    return (
                      <div key={tid} className="flex items-center gap-2">
                        {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-4 h-4 shrink-0 rounded-full" style={{ backgroundColor: tm?.colorCode || "#E10600" }} />}
                        <span className="text-[9px] text-white truncate flex-1" style={{ fontFamily: "var(--font-display)" }}>{tm?.name || tid}</span>
                        <span className="text-[9px] text-[#E10600] font-bold">{stats.points}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Consistency Score */}
              <div className="flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Consistency</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{consistencyScore}%</span>
                <span className="text-[8px] text-[#A1A1AA] mt-0.5">points finish rate</span>
              </div>

              {/* Clutch Score */}
              <div className="flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Clutch Score</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{clutchWins}</span>
                <span className="text-[8px] text-[#A1A1AA] mt-0.5">wins from P{4}+</span>
              </div>
            </div>
          </div>

          {/* Comeback & Recovery Stats */}
          {(() => {
            const valid = results.filter((r) => r.position > 0 && r.position < 999);
            const winsFromOutsideT10 = results.filter((r) => r.position === 1 && Number(r.grid) > 10).length;
            const podiumsFromOutsideT10 = results.filter((r) => r.position >= 1 && r.position <= 3 && Number(r.grid) > 10).length;
            let biggestGain: { grid: number; position: number; gain: number; raceId: string; raceName: string } | null = null;
            let totalPosGained = 0;
            let recoveryDrives = 0;
            for (const r of valid) {
              const grid = Number(r.grid);
              if (grid > 0) {
                const gain = Math.max(0, grid - r.position);
                if (gain > 0) {
                  totalPosGained += gain;
                  recoveryDrives++;
                  if (!biggestGain || gain > biggestGain.gain) {
                    const race = races.find((rc) => rc.id === r.raceId);
                    biggestGain = { grid, position: r.position, gain, raceId: r.raceId, raceName: race?.name || r.raceId };
                  }
                }
              }
            }
            const avgGain = recoveryDrives > 0 ? (totalPosGained / recoveryDrives).toFixed(1) : "0";
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Activity className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Comeback & Recovery Stats
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-black/40 border border-white/5">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Wins from outside Top 10</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{winsFromOutsideT10}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Podiums from outside Top 10</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{podiumsFromOutsideT10}</span>
                  </div>
                  {biggestGain && (
                    <div className="p-3 bg-black/40 border border-white/5 col-span-2">
                      <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Biggest Grid Gain</span>
                      <Link to={`/races/${biggestGain.raceId}`} className="group inline-flex items-center gap-1.5">
                        <span className="text-xl font-black text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>+{biggestGain.gain}</span>
                        <span className="text-[10px] text-[#A1A1AA] group-hover:text-white transition-colors">(P{biggestGain.grid} &rarr; P{biggestGain.position})</span>
                      </Link>
                      <Link to={`/races/${biggestGain.raceId}`} className="block text-[9px] text-[#A1A1AA] mt-0.5 hover:text-white transition-colors truncate">{biggestGain.raceName}</Link>
                    </div>
                  )}
                  <div className="p-3 bg-black/40 border border-white/5">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Total Positions Gained</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>+{totalPosGained}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Avg Gain per Recovery</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>+{avgGain}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Streaks */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Streaks
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Longest Podium Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestPodiumStreak}</span>
                <span className="text-[8px] text-[#A1A1AA] mt-0.5">{longestPodiumStreak === 1 ? "race" : "races"}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Longest Win Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestWinStreak}</span>
                <span className="text-[8px] text-[#A1A1AA] mt-0.5">{longestWinStreak === 1 ? "race" : "races"}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1">Longest Points Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestPointsStreak}</span>
                <span className="text-[8px] text-[#A1A1AA] mt-0.5">{longestPointsStreak === 1 ? "race" : "races"}</span>
              </div>
            </div>
          </div>

          {/* Qualifying Specialist */}
          {(() => {
            const validGrids = results.filter((r) => Number(r.grid) > 0);
            const total = validGrids.length;
            if (total === 0) return null;
            const frontRow = validGrids.filter((r) => Number(r.grid) <= 2).length;
            const top3 = validGrids.filter((r) => Number(r.grid) <= 3).length;
            const top10 = validGrids.filter((r) => Number(r.grid) <= 10).length;
            const avgGrid = validGrids.reduce((s, r) => s + Number(r.grid), 0) / total;
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Zap className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Qualifying Specialist
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Front Row Starts</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{frontRow}</span>
                    <span className="text-[9px] text-[#71717A]">{total > 0 ? Math.round((frontRow / total) * 100) : 0}%</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Top 3 Starts</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{top3}</span>
                    <span className="text-[9px] text-[#71717A]">{total > 0 ? Math.round((top3 / total) * 100) : 0}%</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Top 10 Starts</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{top10}</span>
                    <span className="text-[9px] text-[#71717A]">{total > 0 ? Math.round((top10 / total) * 100) : 0}%</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Avg Grid Position</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{avgGrid.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Racecraft Metrics */}
          {(() => {
            const classified = results.filter((r) => r.position > 0 && r.position < 999);
            const total = classified.length;
            if (total === 0) return null;
            const avgFinish = classified.reduce((s, r) => s + r.position, 0) / total;
            const validGrids = results.filter((r) => Number(r.grid) > 0);
            const avgGrid = validGrids.length > 0 ? validGrids.reduce((s, r) => s + Number(r.grid), 0) / validGrids.length : 0;
            const posGained = validGrids.reduce((s, r) => s + Math.max(0, Number(r.grid) - r.position), 0);
            const posGainedPerRace = total > 0 ? posGained / total : 0;
            const pointsFinishes = results.filter((r) => r.points > 0).length;
            const top10Finishes = classified.filter((r) => r.position <= 10).length;
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Activity className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Racecraft Metrics
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Avg Finish Position</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{avgFinish.toFixed(1)}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Avg Grid Position</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{avgGrid.toFixed(1)}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Positions Gained / Race</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>+{posGainedPerRace.toFixed(1)}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Points Finishes</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{pointsFinishes}</span>
                    <span className="text-[9px] text-[#71717A]">{total > 0 ? Math.round((pointsFinishes / total) * 100) : 0}%</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center col-span-2">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Top 10 Finishes</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{top10Finishes}</span>
                    <span className="text-[9px] text-[#71717A]">{total > 0 ? Math.round((top10Finishes / total) * 100) : 0}% of classified finishes</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Championship Performance */}
          {(() => {
            const runnerUps = seasonFinishes.filter((f) => f.position === 2).length;
            const top3Finishes = seasonFinishes.filter((f) => f.position <= 3).length;
            const seasonsRaced = seasonFinishes.length;
            if (seasonsRaced === 0) return null;
            const seasonsByYear = new Map<number, { raceOrder: { raceId: string; round: number }[] }>();
            for (const race of races) {
              if (!seasonsByYear.has(race.season)) seasonsByYear.set(race.season, { raceOrder: [] });
              seasonsByYear.get(race.season)!.raceOrder.push({ raceId: race.id, round: race.round });
            }
            for (const [, s] of seasonsByYear) s.raceOrder.sort((a, b) => a.round - b.round);
            let seasonsLed = 0;
            let roundsLed = 0;
            for (const [season, { raceOrder }] of seasonsByYear) {
              const cumulativePoints = new Map<string, number>();
              let driverEverLed = false;
              for (const { raceId } of raceOrder) {
                const raceResults = allResults.filter((r) => r.raceId === raceId);
                const raceSprints = sprintResults.filter((s) => s.raceId === raceId);
                for (const r of raceResults) cumulativePoints.set(r.driverId, (cumulativePoints.get(r.driverId) || 0) + r.points);
                for (const s of raceSprints) cumulativePoints.set(s.driverId, (cumulativePoints.get(s.driverId) || 0) + s.points);
                const sorted = [...cumulativePoints.entries()].sort(([, a], [, b]) => b - a);
                if (sorted.length > 0 && sorted[0][0] === id) {
                  roundsLed++;
                  driverEverLed = true;
                }
              }
              if (driverEverLed) seasonsLed++;
            }
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Trophy className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Championship Performance
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-black/40 border border-white/5 text-center col-span-2">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Championship Runner-Ups</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{runnerUps}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Top 3 Finishes</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{top3Finishes}</span>
                    <span className="text-[9px] text-[#71717A]">{seasonsRaced > 0 ? Math.round((top3Finishes / seasonsRaced) * 100) : 0}%</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Seasons Leading WDC</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{seasonsLed}</span>
                  </div>
                  <div className="p-3 bg-black/40 border border-white/5 text-center col-span-2">
                    <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none mb-1 block">Rounds Led WDC</span>
                    <span className="text-xl font-black text-white mt-1 block" style={{ fontFamily: "var(--font-display)" }}>{roundsLed}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Driver DNA */}
          {(() => {
            const classified = results.filter((r) => r.position > 0 && r.position < 999);
            const total = classified.length;
            if (total === 0 || !driver) return null;
            const validGrids = results.filter((r) => Number(r.grid) > 0);
            const avgGrid = validGrids.length > 0 ? validGrids.reduce((s, r) => s + Number(r.grid), 0) / validGrids.length : 15;
            const avgFinish = classified.reduce((s, r) => s + r.position, 0) / total;
            const posGained = validGrids.reduce((s, r) => s + Math.max(0, Number(r.grid) - r.position), 0);
            const avgGain = validGrids.length > 0 ? posGained / validGrids.length : 0;
            const stdDev = Math.sqrt(classified.reduce((s, r) => s + (r.position - avgFinish) ** 2, 0) / total);
            const bestChampPos = seasonFinishes.length > 0 ? Math.min(...seasonFinishes.map((f) => f.position)) : 99;
            const runnerUps = seasonFinishes.filter((f) => f.position === 2).length;
            const top3Finishes = seasonFinishes.filter((f) => f.position <= 3).length;
            const seasonsRaced = seasonFinishes.length;
            const bestSeasonWins = Math.max(...[...seasonStatsMap.values()].map((s) => s.wins), 0);
            const bestSeasonRaces = Math.max(...[...seasonStatsMap.values()].map((s) => {
              const seasonRaces = results.filter((r) => raceSeasonMap.get(r.raceId) === [...seasonStatsMap.keys()].find((k) => seasonStatsMap.get(k) === s));
              return seasonRaces.length;
            }), 1);
            const bestSeasonWinPct = bestSeasonRaces > 0 ? (bestSeasonWins / bestSeasonRaces) * 100 : 0;
            const overtaking = Math.min(100, Math.max(0, Math.round(avgGain * 12)));
            const consistency = Math.max(0, Math.min(100, Math.round(100 - stdDev * 8)));
            const qualifying = Math.min(100, Math.max(0, Math.round(100 - (avgGrid - 1) * 5.5)));
            const racecraftBase = Math.max(0, 100 - (avgFinish - 1) * 5.5);
            const racecraftBonus = Math.min(20, avgGain * 3);
            const racecraft = Math.min(100, Math.round(racecraftBase + racecraftBonus));
            const championship = Math.min(100, Math.round(
              (driver.championships || 0) * 35 + runnerUps * 15 + Math.max(0, top3Finishes - (driver.championships || 0) - runnerUps) * 5
            ));
            const peakChampBonus = bestChampPos === 1 ? 40 : bestChampPos === 2 ? 25 : bestChampPos === 3 ? 15 : 0;
            const peakWinBonus = Math.min(40, Math.round(bestSeasonWinPct * 0.8));
            const peakFinishBonus = Math.min(20, classified.some((r) => r.position === 1) ? 20 : 0);
            const peak = Math.min(100, Math.round(peakChampBonus + peakWinBonus + peakFinishBonus));
            const scores = [
              { label: "Overtaking", value: overtaking, color: "#FF6B35" },
              { label: "Consistency", value: consistency, color: "#22C55E" },
              { label: "Qualifying", value: qualifying, color: "#3B82F6" },
              { label: "Racecraft", value: racecraft, color: "#E10600" },
              { label: "Championship", value: championship, color: "#FFD700" },
              { label: "Peak", value: peak, color: "#A855F7" },
            ];
            const cx = 120, cy = 120, radius = 80;
            const angles = [-90, -30, 30, 90, 150, 210];
            const toPoint = (value: number, angleDeg: number) => {
              const rad = (angleDeg * Math.PI) / 180;
              const r = radius * (value / 100);
              return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
            };
            const gridLevels = [25, 50, 75];
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Zap className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Driver DNA
                </h3>
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <svg viewBox="0 0 240 240" className="w-64 h-64 shrink-0">
                    {/* Grid rings */}
                    {gridLevels.map((level) => (
                      <polygon
                        key={level}
                        points={angles.map((a) => {
                          const p = toPoint(level, a);
                          return `${p.x},${p.y}`;
                        }).join(" ")}
                        fill="none"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                    ))}
                    {/* Axes */}
                    {angles.map((a, i) => {
                      const end = toPoint(100, a);
                      return (
                        <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                      );
                    })}
                    {/* Data polygon */}
                    <polygon
                      points={scores.map((s, i) => {
                        const p = toPoint(s.value, angles[i]);
                        return `${p.x},${p.y}`;
                      }).join(" ")}
                      fill="rgba(225,6,0,0.15)"
                      stroke="#E10600"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Data points */}
                    {scores.map((s, i) => {
                      const p = toPoint(s.value, angles[i]);
                      return <circle key={i} cx={p.x} cy={p.y} r="3.5" fill={s.color} stroke="#000" strokeWidth="1.5" />;
                    })}
                    {/* Labels */}
                    {scores.map((s, i) => {
                      const p = toPoint(120, angles[i]);
                      const anchor = angles[i] === -90 ? "middle" : angles[i] < 90 && angles[i] > -90 ? "start" : "end";
                      return (
                        <text
                          key={i}
                          x={p.x}
                          y={p.y}
                          textAnchor={anchor}
                          dominantBaseline="middle"
                          fill="#A1A1AA"
                          fontSize="7"
                          fontFamily="var(--font-display)"
                          fontWeight="700"
                        >
                          {s.label}
                        </text>
                      );
                    })}
                    {/* Center dot */}
                    <circle cx={cx} cy={cy} r="2" fill="#fff" opacity="0.3" />
                  </svg>
                  <div className="flex-1 grid grid-cols-2 gap-2 w-full">
                    {scores.map((s) => (
                      <div key={s.label} className="flex items-center gap-2">
                        <div className="w-2 h-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-wider">{s.label}</span>
                            <span className="text-[11px] font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: s.color }}>{s.value}</span>
                          </div>
                          <div className="w-full h-1.5 bg-black/60 mt-0.5 overflow-hidden">
                            <div className="h-full transition-all" style={{ width: `${s.value}%`, backgroundColor: s.color, opacity: 0.7 }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Hall of Fame */}
          {(() => {
            const careerWins = results.filter((r) => r.position === 1).length;
            const careerPodiums = results.filter((r) => r.position >= 1 && r.position <= 3).length;
            const careerPoles = results.filter((r) => Number(r.grid) === 1).length;
            const careerPoints = results.reduce((s, r) => s + r.points, 0);
            const allStats = new Map<string, { wins: number; podiums: number; poles: number; points: number }>();
            for (const r of allResults) {
              if (!allStats.has(r.driverId)) allStats.set(r.driverId, { wins: 0, podiums: 0, poles: 0, points: 0 });
              const s = allStats.get(r.driverId)!;
              if (r.position === 1) s.wins++;
              if (r.position >= 1 && r.position <= 3) s.podiums++;
              if (Number(r.grid) === 1) s.poles++;
              s.points += r.points;
            }
            const totalDrivers = allStats.size;
            const rankIn = (field: "wins" | "podiums" | "poles" | "points") => {
              const sorted = [...allStats.entries()].sort(([, a], [, b]) => b[field] - a[field]);
              const idx = sorted.findIndex(([did]) => did === id);
              return idx + 1;
            };
            const ranks = [
              { label: "Wins", rank: rankIn("wins"), value: careerWins, color: "#22C55E" },
              { label: "Podiums", rank: rankIn("podiums"), value: careerPodiums, color: "#3B82F6" },
              { label: "Poles", rank: rankIn("poles"), value: careerPoles, color: "#FFD700" },
              { label: "Points", rank: rankIn("points"), value: Math.round(careerPoints), color: "#A855F7" },
            ];
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Trophy className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Hall of Fame
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {ranks.map((r) => (
                    <div key={r.label} className="p-3 bg-black/40 border border-white/5 text-center">
                      <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest block">All-Time {r.label}</span>
                      <span className="text-2xl font-black mt-1 block" style={{ fontFamily: "var(--font-display)", color: r.color }}>
                        #{r.rank}
                      </span>
                      <span className="text-[9px] text-[#71717A]">{r.value} &middot; {totalDrivers} drivers</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Race Achievement Hub */}
          {(() => {
            const wins = results.filter((r) => r.position === 1);
            const totalWins = wins.length;
            const totalPoles = results.filter((r) => Number(r.grid) === 1).length;
            const totalFLs = results.filter((r) => r.fastestLapRank === 1).length;
            const grandSlams = results.filter((r) => r.position === 1 && Number(r.grid) === 1 && r.fastestLapRank === 1).length;
            const ledEveryLap = results.filter((r) => r.position === 1 && Number(r.grid) === 1).length;
            const achievements = [
              { label: "Grand Slams", value: grandSlams, suffix: "", color: "#FFD700" },
              { label: "Poles", value: totalPoles, suffix: "", color: "#3B82F6" },
              { label: "Wins", value: totalWins, suffix: "", color: "#22C55E" },
              { label: "Fastest Laps", value: totalFLs, suffix: "", color: "#A855F7" },
              { label: "Led Every Lap", value: ledEveryLap, suffix: "", color: "#E10600" },
            ];
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Award className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Race Achievement Hub
                </h3>
                <div className="grid grid-cols-5 gap-2">
                  {achievements.map((a) => (
                    <div key={a.label} className="p-3 bg-black/40 border border-white/5 text-center">
                      <span className="text-2xl font-black block" style={{ fontFamily: "var(--font-display)", color: a.color }}>{a.value}</span>
                      <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest mt-1 block">{a.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Season Records */}
          {(() => {
            const seasonMap = new Map<number, { wins: number; podiums: number; poles: number; points: number; fastestLaps: number; races: number }>();
            for (const r of results) {
              const season = raceSeasonMap.get(r.raceId);
              if (season === undefined) continue;
              if (!seasonMap.has(season)) seasonMap.set(season, { wins: 0, podiums: 0, poles: 0, points: 0, fastestLaps: 0, races: 0 });
              const s = seasonMap.get(season)!;
              s.races++;
              s.points += r.points;
              if (r.position === 1) s.wins++;
              if (r.position >= 1 && r.position <= 3) s.podiums++;
              if (Number(r.grid) === 1) s.poles++;
              if (r.fastestLapRank === 1) s.fastestLaps++;
            }
            const entries = [...seasonMap.entries()].filter(([, s]) => s.races >= 5);
            if (entries.length === 0) return null;
            const best = entries.reduce((a, b) => (a[1].points > b[1].points ? a : b));
            const worst = entries.reduce((a, b) => (a[1].points < b[1].points ? a : b));
            const mostWins = entries.reduce((a, b) => (a[1].wins > b[1].wins ? a : b));
            const mostPodiums = entries.reduce((a, b) => (a[1].podiums > b[1].podiums ? a : b));
            const mostPoles = entries.reduce((a, b) => (a[1].poles > b[1].poles ? a : b));
            const mostPoints = entries.reduce((a, b) => (a[1].points > b[1].points ? a : b));
            const mostFLs = entries.reduce((a, b) => (a[1].fastestLaps > b[1].fastestLaps ? a : b));
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Trophy className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Season Records
                </h3>
                <div className="space-y-2">
                  {[
                    { label: "Best Season", season: best[0], points: best[1].points, suffix: "pts" },
                    { label: "Worst Season", season: worst[0], points: worst[1].points, suffix: "pts" },
                    { label: "Most Wins in a Season", season: mostWins[0], points: mostWins[1].wins, suffix: "wins" },
                    { label: "Most Podiums in a Season", season: mostPodiums[0], points: mostPodiums[1].podiums, suffix: "podiums" },
                    { label: "Most Poles in a Season", season: mostPoles[0], points: mostPoles[1].poles, suffix: "poles" },
                    { label: "Most Points in a Season", season: mostPoints[0], points: mostPoints[1].points, suffix: "pts" },
                    { label: "Most Fastest Laps in a Season", season: mostFLs[0], points: mostFLs[1].fastestLaps, suffix: "fastest laps" },
                  ].map((rec) => (
                    <div key={rec.label} className="flex items-center justify-between py-1.5 px-2 -mx-2 bg-black/40 border border-white/5">
                      <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider">{rec.label}</span>
                      <span className="text-xs font-black tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                        {rec.points} <span className="text-[9px] text-[#71717A] font-normal normal-case">{rec.suffix}</span>
                        <span className="text-[10px] text-[#A1A1AA] ml-2 font-normal">{rec.season}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Career Milestones */}
          {(() => {
            const sorted = results
              .map((r) => ({ ...r, season: raceSeasonMap.get(r.raceId) || 0 }))
              .sort((a, b) => a.season - b.season || (races.find((rc) => rc.id === a.raceId)?.round || 0) - (races.find((rc) => rc.id === b.raceId)?.round || 0));
            const raceLookup = (raceId: string) => races.find((r) => r.id === raceId);
            const out: { label: string; raceId: string; raceName: string; season: number; round: number }[] = [];
            let raceCount = 0, winCount = 0, podiumCount = 0, poleCount = 0;
            let hasPoints = false, hasPodium = false, hasPole = false, hasWin = false;
            let lastPodium: typeof sorted[0] | null = null, lastWin: typeof sorted[0] | null = null;
            let firstPoints: typeof sorted[0] | null = null, firstPodium: typeof sorted[0] | null = null;
            let firstPole: typeof sorted[0] | null = null, firstWin: typeof sorted[0] | null = null;
            for (const r of sorted) {
              raceCount++;
              const race = raceLookup(r.raceId);
              if (!race) continue;
              if (r.position >= 1 && r.position <= 3) { podiumCount++; lastPodium = r; if (!hasPodium) { hasPodium = true; firstPodium = r; } }
              if (r.position === 1) { winCount++; lastWin = r; if (!hasWin) { hasWin = true; firstWin = r; } }
              if (Number(r.grid) === 1) { poleCount++; if (!hasPole) { hasPole = true; firstPole = r; } }
              if (r.points > 0 && !hasPoints) { hasPoints = true; firstPoints = r; }
              if (raceCount === 100) out.push({ label: "100th Race", raceId: r.raceId, raceName: race.name, season: race.season, round: race.round });
              if (podiumCount === 100) out.push({ label: "100th Podium", raceId: r.raceId, raceName: race.name, season: race.season, round: race.round });
              if (winCount === 50) out.push({ label: "50th Win", raceId: r.raceId, raceName: race.name, season: race.season, round: race.round });
              if (poleCount === 50) out.push({ label: "50th Pole", raceId: r.raceId, raceName: race.name, season: race.season, round: race.round });
            }
            const push = (r: typeof sorted[0] | null, label: string) => { if (r) { const race = raceLookup(r.raceId); if (race) out.push({ label, raceId: r.raceId, raceName: race.name, season: race.season, round: race.round }); } };
            push(firstPoints, "First Points Finish");
            push(firstPodium, "First Podium");
            push(firstPole, "First Pole");
            push(firstWin, "First Win");
            push(lastWin, "Last Win");
            push(lastPodium, "Latest Podium");
            if (out.length === 0) return null;
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Award className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Career Milestones
                </h3>
                <div className="relative pl-5">
                  <div className="absolute left-[7px] top-1 bottom-1 w-px bg-white/10" />
                  <div className="space-y-0">
                    {out.map((m, i) => {
                      const colors = ["#FFD700", "#C0C0C0", "#CD7F32"];
                      const isFirst = m.label.startsWith("First");
                      const isLast = m.label.startsWith("Last") || m.label.startsWith("Latest");
                      const isMilestone = !isFirst && !isLast;
                      const dotColor = isMilestone ? "#E10600" : isFirst ? "#22C55E" : "#3B82F6";
                      return (
                        <Link key={`${m.label}-${m.raceId}`} to={`/races/${m.raceId}`} className="relative flex items-start gap-3 py-2.5 group">
                          <div className="absolute left-[-19px] top-[13px] w-[11px] h-[11px] rounded-full border-2 border-black" style={{ backgroundColor: dotColor }} />
                          <div className="flex-1 min-w-0">
                            <span className="block text-[12px] font-bold text-white group-hover:text-[#E10600] transition-colors">{m.label}</span>
                            <span className="block text-[9px] text-[#A1A1AA] mt-0.5 truncate">{m.raceName}</span>
                            <span className="block text-[8px] text-[#71717A] uppercase tracking-wider">{m.season} &middot; Round #{m.round}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Rivalries Hub */}
          {(() => {
            const rivalData = new Map<string, { races: number; battles: number; totalGap: number; won: number; lost: number }>();
            for (const r of results) {
              const sameRaceDrivers = allResults.filter((ar) => ar.raceId === r.raceId && ar.driverId !== id);
              for (const sr of sameRaceDrivers) {
                if (!rivalData.has(sr.driverId)) rivalData.set(sr.driverId, { races: 0, battles: 0, totalGap: 0, won: 0, lost: 0 });
                const d = rivalData.get(sr.driverId)!;
                d.races++;
                if (r.position > 0 && r.position < 999 && sr.position > 0 && sr.position < 999) {
                  d.totalGap += Math.abs(r.position - sr.position);
                  if (r.position < sr.position) d.won++;
                  else if (r.position > sr.position) d.lost++;
                  if (Math.abs(r.position - sr.position) <= 2) d.battles++;
                }
              }
            }
            if (rivalData.size === 0) return null;
            const entries = [...rivalData.entries()].map(([did, data]) => ({ driverId: did, ...data, avgGap: data.races > 0 ? data.totalGap / data.races : 99 }));
            const byBattles = [...entries].sort((a, b) => b.battles - a.battles);
            const byRaces = [...entries].sort((a, b) => b.races - a.races);
            const byGap = [...entries].filter((e) => e.races >= 5).sort((a, b) => a.avgGap - b.avgGap);
            const byWon = [...entries].sort((a, b) => b.won - a.won);
            const byLost = [...entries].sort((a, b) => b.lost - a.lost);
            const greatestRival = byBattles[0];
            const closestRival = byGap[0] || null;
            const mostFaced = byRaces[0];
            const mostDefeated = byWon[0];
            const mostDefeatedBy = byLost[0];
            const driverPhoto = (did: string) => allDrivers.find((d) => d.id === did)?.imageUrl;
            const driverName = (did: string) => allDrivers.find((d) => d.id === did)?.familyName || did;
            const cards = [
              { label: "Greatest Rival", data: greatestRival, sub: (d: typeof greatestRival) => `${d.battles} close battles` },
              { label: "Closest Rival", data: closestRival, sub: (d: typeof closestRival) => `${d.avgGap.toFixed(1)} avg gap` },
              { label: "Most Faced", data: mostFaced, sub: (d: typeof mostFaced) => `${d.races} races` },
              { label: "Most Defeated", data: mostDefeated, sub: (d: typeof mostDefeated) => `${d.won} times` },
              { label: "Most Defeated By", data: mostDefeatedBy, sub: (d: typeof mostDefeatedBy) => `${d.lost} times` },
            ];
            return (
              <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
                <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                  <Users className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                  Rivalries Hub
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {cards.map((card) => {
                    if (!card.data) return null;
                    return (
                      <Link
                        key={card.label}
                        to={`/drivers/${card.data.driverId}`}
                        className="p-3 bg-black/40 border border-white/5 hover:bg-white/[0.03] transition-colors group"
                      >
                        <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest leading-none block mb-1">{card.label}</span>
                        <div className="flex items-center gap-2 mt-1">
                          {driverPhoto(card.data.driverId) && (
                            <img src={driverPhoto(card.data.driverId)} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className="block text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">
                              {driverName(card.data.driverId)}
                            </span>
                            <span className="block text-[8px] text-[#A1A1AA] mt-0.5">{card.sub(card.data)}</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

      </div>
    </div>
  );
}


