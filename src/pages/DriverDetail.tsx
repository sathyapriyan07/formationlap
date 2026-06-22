import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit as CircuitType, RaceResult, Race, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import { Award, Trophy, MapPin, Calendar, Clock, Activity, RefreshCw, AlertTriangle, ArrowLeft, Layers, Flag, Star, Users, Zap, ChevronDown, ChevronUp } from "lucide-react";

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
  const [teamTab, setTeamTab] = useState<"wins" | "podiums" | "poles" | "points" | "shared" | "h2h">("wins");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);
  const [resultFilter, setResultFilter] = useState<"career" | "season" | "team">("season");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [bioExpanded, setBioExpanded] = useState(false);
  const [circuitTab, setCircuitTab] = useState<"wins" | "podiums" | "poles" | "favorites" | "heatmap">("wins");
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [analyticsTab, setAnalyticsTab] = useState<"winsChart" | "podiumsChart" | "champFinishes" | "teamDist">("winsChart");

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

  const renderCircuitRow = (cr: typeof circuitRecords[number], stat: "wins" | "podiums" | "poles", statLabel: string, accent: boolean) => (
    <Link
      to={`/circuits/${cr.circuitId}`}
      className="group flex items-center gap-3 relative overflow-hidden py-3"
      style={{
        backgroundColor: "#1E1E2A",
        border: "1px solid #38383F",
        borderLeftWidth: "4px",
        borderLeftColor: accent ? "#E8002D" : "#38383F",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = accent ? "#E8002D" : "#888";
        (e.currentTarget as HTMLElement).style.borderLeftColor = accent ? "#E8002D" : "#888";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
        (e.currentTarget as HTMLElement).style.borderLeftColor = accent ? "#E8002D" : "#38383F";
      }}
    >
      <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: accent ? "#E8002D" : "#38383F" }} />
      <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
        <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
          {cr.circuit?.imageUrl ? (
            <img src={cr.circuit.imageUrl} alt={cr.circuit.name} className="w-full h-full object-contain" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-[#38383F]" />
          )}
        </div>
      </div>
      <div className="relative z-10 flex-1 min-w-0 pr-3">
        <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ fontFamily: "var(--font-display)" }}>
          {cr.circuit?.name || cr.circuitId}
        </span>
        {cr.circuit && (
          <span className="text-[9px] text-[#8899a6]">{cr.circuit.locality}, {cr.circuit.country}</span>
        )}
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[9px] text-[#8899a6]">{cr.starts} {cr.starts === 1 ? "start" : "starts"}</span>
          <span className="text-[9px] font-bold" style={{ color: accent ? "#E8002D" : "#8899a6" }}>{cr[stat]} {statLabel}</span>
        </div>
      </div>
      <div className="relative z-10 shrink-0 pr-4 text-right">
        <span className="font-display font-black text-sm" style={{ color: accent ? "#E8002D" : "#8899a6" }}>P{cr.bestFinish}</span>
        <span className="text-[9px] text-[#8899a6] ml-1">best</span>
      </div>
    </Link>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14181C] flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs text-[#8899a6] uppercase tracking-widest">Gathering racer data...</p>
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-[#14181C] text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 border border-white/5 bg-[#1A1C23]">
          <AlertTriangle className="w-12 h-12 text-[#E8002D] mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Driver Not Found</h1>
          <p className="text-[#8899a6] text-sm mb-6">The requested driver profile cannot be matched with stored database records.</p>
          <Link to="/drivers" className="bg-[#E8002D] text-white text-xs font-bold px-6 py-3 rounded-sm uppercase">
            Return to Grid
          </Link>
        </div>
      </div>
    );
  }



  return (
    <div id="driver-detail-view" className="bg-[#14181C] min-h-screen text-white pt-20 pb-20">
      
      {/* Cinematic Hero Cover Section */}
      <div className="relative w-full min-h-[70vh] overflow-hidden bg-[#14181C] flex items-end">
        <img
          src={driver.bannerUrl || driver.imageUrl}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.25] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14181C] via-[#14181C]/50 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#14181C] to-transparent z-10" />

        {/* Team color accent stripe at bottom */}
        {team && (
          <div className="absolute bottom-0 left-0 right-0 z-10 h-1" style={{ backgroundColor: team.colorCode || "#E8002D" }} />
        )}

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="flex items-center space-x-6">
              <div className="relative w-24 h-24 md:w-36 md:h-36 overflow-hidden border-2 border-white/10 shrink-0 bg-[#1A1C23]">
                <img
                  src={driver.imageUrl}
                  alt={driver.familyName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="text-left">
                <Link to="/drivers" className="inline-flex items-center space-x-1 text-[10px] text-[#8899a6] hover:text-white mb-2 uppercase tracking-widest">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Drivers Directory</span>
                </Link>
                <h1 className="font-display text-2xl md:text-5xl font-extrabold text-white leading-none tracking-tight">
                  {driver.givenName}{" "}
                  <span className="uppercase text-white font-black block md:inline">{driver.familyName}</span>
                </h1>
                <p className="text-[11px] tracking-widest text-[#8899a6] uppercase mt-2.5 flex items-center gap-1.5 font-semibold">
                  <span className="bg-[#E8002D] text-white text-[9px] font-black px-1.5 py-0.5 leading-none">#{driver.permanentNumber}</span>
                  <span>{driver.code}</span>
                  <span className="text-[#8899a6]">-</span>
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
                  backgroundColor: "#1E1E2A",
                  border: "1px solid #38383F",
                  borderLeftWidth: "4px",
                  borderLeftColor: team.colorCode || "#E8002D",
                }}
                onMouseEnter={(e) => {
                  const c = team.colorCode || "#E8002D";
                  (e.currentTarget as HTMLElement).style.borderColor = c;
                  (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                }}
                onMouseLeave={(e) => {
                  const c = team.colorCode || "#E8002D";
                  (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                  (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                }}
              >
                <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />
                <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                  <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                    <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-full h-full object-contain" />
                  </div>
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] text-[#8899a6] block leading-none uppercase tracking-wider">ACTIVE DRIVER FOR</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest block mt-0.5" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{team.name}</span>
                </div>
              </Link>
            )}
          </div>

          {/* Driver Legacy Panel */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Key stats */}
            <div className="flex items-center gap-4 md:gap-6 flex-wrap">
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-black text-white tabular-nums leading-none" style={{ fontFamily: "var(--font-display)" }}>{driver.championships}</p>
                <p className="text-[9px] uppercase tracking-widest text-[#8899a6] mt-1" style={{ fontFamily: "var(--font-display)" }}>Titles</p>
              </div>
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-black text-white tabular-nums leading-none" style={{ fontFamily: "var(--font-display)" }}>{careerWins}</p>
                <p className="text-[9px] uppercase tracking-widest text-[#8899a6] mt-1" style={{ fontFamily: "var(--font-display)" }}>Wins</p>
              </div>
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-black text-white tabular-nums leading-none" style={{ fontFamily: "var(--font-display)" }}>{careerPoles}</p>
                <p className="text-[9px] uppercase tracking-widest text-[#8899a6] mt-1" style={{ fontFamily: "var(--font-display)" }}>Poles</p>
              </div>
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-black text-white tabular-nums leading-none" style={{ fontFamily: "var(--font-display)" }}>{careerRaces}</p>
                <p className="text-[9px] uppercase tracking-widest text-[#8899a6] mt-1" style={{ fontFamily: "var(--font-display)" }}>Starts</p>
              </div>
            </div>

            {/* First / Latest Win */}
            <div className="flex items-center gap-4">
              {firstWin && (
                <div className="bg-black/40 border border-white/5 p-3 flex-1">
                  <p className="text-[8px] uppercase tracking-widest text-[#8899a6] font-bold" style={{ fontFamily: "var(--font-display)" }}>First Win</p>
                  <Link to={`/races/${firstWin.id}`} className="text-[11px] font-bold text-white hover:text-[#E8002D] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                    {firstWin.name}
                  </Link>
                  <p className="text-[9px] text-[#8899a6] mt-0.5">{firstWin.season}</p>
                </div>
              )}
              {lastWin && lastWin.id !== firstWin?.id && (
                <div className="bg-black/40 border border-white/5 p-3 flex-1">
                  <p className="text-[8px] uppercase tracking-widest text-[#8899a6] font-bold" style={{ fontFamily: "var(--font-display)" }}>Latest Win</p>
                  <Link to={`/races/${lastWin.id}`} className="text-[11px] font-bold text-white hover:text-[#E8002D] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                    {lastWin.name}
                  </Link>
                  <p className="text-[9px] text-[#8899a6] mt-0.5">{lastWin.season}</p>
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
                  <p className="text-[8px] uppercase tracking-widest text-[#8899a6] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Career Timeline</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {teamTimeline.map((entry, idx) => {
                      const tm = constructors.find((c) => c.id === entry.constructorId);
                      const tmColor = tm?.colorCode || "#E8002D";
                      const isCurrent = entry.seasonTo >= latestYear;
                      return (
                        <div key={entry.constructorId} className="flex items-center gap-1">
                          {idx > 0 && <span className="text-[#38383F] text-[10px]">→</span>}
                          <Link
                            to={`/teams/${entry.constructorId}`}
                            className="group relative flex items-center gap-1.5 px-2.5 py-1.5 border transition-colors"
                            style={{
                              borderColor: isCurrent ? tmColor : "#38383F",
                              backgroundColor: isCurrent ? `${tmColor}15` : "transparent",
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = tmColor;
                              (e.currentTarget as HTMLElement).style.backgroundColor = `${tmColor}20`;
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = isCurrent ? tmColor : "#38383F";
                              (e.currentTarget as HTMLElement).style.backgroundColor = isCurrent ? `${tmColor}15` : "transparent";
                            }}
                          >
                            {tm?.logoUrl && (
                              <img src={tm.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                            )}
                            <span className="text-[10px] font-bold uppercase text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {tm?.name || entry.constructorId}
                            </span>
                            <span className="text-[8px] text-[#8899a6] ml-0.5">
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

      {/* Career Journey */}
      {(() => {
        const debutSeason = resultYears.length > 0 ? resultYears[resultYears.length - 1] : 0;
        const champSeasons = seasonFinishes.filter((f) => f.position === 1).map((f) => f.season);
        const firstWinSeason = firstWin ? races.find((r) => r.id === firstWin.id)?.season || 0 : 0;

        interface JourneyItem {
          year: number;
          label: string;
          type: "debut" | "champion" | "team" | "win";
          constructorId?: string;
        }

        const journeyMap = new Map<number, JourneyItem[]>();

        if (debutSeason > 0) {
          journeyMap.set(debutSeason, [{ year: debutSeason, label: "Debut", type: "debut" }]);
        }
        if (firstWinSeason > 0 && !champSeasons.includes(firstWinSeason)) {
          const existing = journeyMap.get(firstWinSeason) || [];
          existing.push({ year: firstWinSeason, label: "First Win", type: "win" });
          journeyMap.set(firstWinSeason, existing);
        }
        for (const cs of champSeasons) {
          const existing = journeyMap.get(cs) || [];
          const champCount = champSeasons.indexOf(cs) + 1;
          const ordinal = champCount === 1 ? "" : champCount === 2 ? "2nd " : champCount === 3 ? "3rd " : `${champCount}th `;
          existing.push({ year: cs, label: `${ordinal}Title`, type: "champion" });
          journeyMap.set(cs, existing);
        }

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

        for (const entry of teamTimeline) {
          const year = entry.seasonFrom;
          const existing = journeyMap.get(year) || [];
          if (!existing.some((e) => e.type === "team" && e.constructorId === entry.constructorId)) {
            const tm = constructors.find((c) => c.id === entry.constructorId);
            existing.push({ year, label: tm?.name || entry.constructorId, type: "team", constructorId: entry.constructorId });
            journeyMap.set(year, existing);
          }
        }

        const milestones = [...journeyMap.entries()]
          .sort(([a], [b]) => a - b)
          .flatMap(([, items]) => items);

        if (milestones.length === 0) return null;

        return (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
            <div className="border border-white/5 bg-[#1A1C23] p-5 overflow-hidden">
              <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-5 pb-2 border-b border-white/5 flex items-center gap-2">
                <Trophy size={14} className="text-[#E8002D]" />
                Career Journey
              </h3>
              <div className="overflow-x-auto pb-2">
                <div className="flex items-center gap-0 min-w-max">
                  {milestones.map((m, idx) => {
                    const isLast = idx === milestones.length - 1;
                    const tm = m.constructorId ? constructors.find((c) => c.id === m.constructorId) : null;
                    const tmColor = tm?.colorCode || "#E8002D";
                    return (
                      <div key={`${m.year}-${m.type}-${idx}`} className="flex items-center">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-14 h-14 rounded-full flex items-center justify-center border-2 shrink-0"
                            style={{
                              borderColor: m.type === "champion" ? "#E8002D" : m.type === "team" ? tmColor : m.type === "debut" ? "#8899a6" : "#FFD700",
                              backgroundColor: m.type === "champion" ? "#E8002D20" : m.type === "team" ? `${tmColor}15` : "#1A1C23",
                            }}
                          >
                            {m.type === "team" && tm?.logoUrl ? (
                              <img src={tm.logoUrl} alt="" className="w-6 h-6 object-contain" />
                            ) : m.type === "champion" ? (
                              <Trophy size={16} className="text-[#E8002D]" />
                            ) : m.type === "win" ? (
                              <Flag size={16} className="text-[#FFD700]" />
                            ) : (
                              <Star size={16} className="text-[#8899a6]" />
                            )}
                          </div>
                          <span className="text-[10px] font-black text-white mt-1.5 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {m.year}
                          </span>
                          <span className="text-[8px] text-[#8899a6] uppercase tracking-wider font-semibold mt-0.5 max-w-[72px] text-center leading-tight">
                            {m.label}
                          </span>
                        </div>
                        {!isLast && (
                          <div className="w-8 h-px bg-gradient-to-r from-white/20 to-white/5 mx-1 mt-[-24px]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Stats Cards and Biography */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Career Stats */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Career Stats <span className="text-[10px] text-[#8899a6] font-normal normal-case">(all seasons)</span>
            </h3>

            {/* Core Stats */}
            <div className="grid grid-cols-5 gap-2 text-center mb-3">
              <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Titles</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{driver.championships}</span>
              </div>
              <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Wins</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerWins}</span>
              </div>
              <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Podiums</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPodiums}</span>
              </div>
              <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Poles</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPoles}</span>
              </div>
              <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Points</span>
                <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPoints}</span>
              </div>
            </div>

            {/* Advanced Stats Toggle */}
            <button
              onClick={() => setShowAdvancedStats(!showAdvancedStats)}
              className="w-full flex items-center justify-between px-3 py-2 bg-black/30 border border-white/5 hover:border-white/10 transition-colors text-[11px] text-[#8899a6] uppercase tracking-widest font-semibold"
            >
              <span>Advanced Stats</span>
              {showAdvancedStats ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {/* Advanced Stats Content */}
            {showAdvancedStats && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-center mt-3">
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Races</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerRaces}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">P2</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerP2}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">P3</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerP3}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Best</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{bestFinishDisplay}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">DNS</span>
                  <span className="text-lg font-black text-yellow-500 mt-1.5 leading-none">{careerDNSs}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">DNFs</span>
                  <span className="text-lg font-black text-red-500 mt-1.5 leading-none">{careerDNFs}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Fastest Laps</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerFastestLaps}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Avg Finish</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">P{careerAvgFinish}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Win %</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerWinPct}%</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Podium %</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPodiumPct}%</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Avg Pts/Season</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerAvgPointsPerSeason}</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Pole Conv %</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerPoleConversion}%</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Win from Pole %</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerWinFromPolePct}%</span>
                </div>
                <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Races Led (est)</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{careerRacesLed}</span>
                </div>
                {firstWin && (
                  <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center col-span-2 sm:col-span-1 md:col-span-2">
                    <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">First Win</span>
                    <Link to={`/races/${firstWin.id}`} className="text-sm font-black text-white mt-1.5 leading-tight text-center hover:text-[#E8002D] transition-colors">{firstWin.name} <span className="text-[10px] text-[#8899a6] font-normal">({firstWin.season})</span></Link>
                  </div>
                )}
                {lastWin && lastWin.id !== firstWin?.id && (
                  <div className="p-2 bg-black/40 border border-white/5 flex flex-col justify-center items-center col-span-2 sm:col-span-1 md:col-span-2">
                    <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Latest Win</span>
                    <Link to={`/races/${lastWin.id}`} className="text-sm font-black text-white mt-1.5 leading-tight text-center hover:text-[#E8002D] transition-colors">{lastWin.name} <span className="text-[10px] text-[#8899a6] font-normal">({lastWin.season})</span></Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Current Season Stats */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              {selectedResultYear} Season Stats
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Points</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPoints}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Wins</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonWins}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Podiums</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPodiums}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Poles</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonPoles}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Races</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonRacesEntered}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Fastest Laps</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonFastestLaps}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Top 10s</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonTop10s}</span>
                </div>
                <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Best Finish</span>
                  <span className="text-lg font-black text-white mt-1.5 leading-none">{seasonBestFinish < 999 ? `P${seasonBestFinish}` : "-"}</span>
                </div>
              </div>
          </div>

          {/* Biography and Metadata */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-semibold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Athlete Biography
            </h3>
            <p className="text-xs md:text-sm font-light text-gray-300 leading-relaxed tracking-wide">
              {bioExpanded || driver.biography.length <= 200 ? driver.biography : `${driver.biography.slice(0, 200)}...`}
            </p>
            {driver.biography.length > 200 && (
              <button
                onClick={() => setBioExpanded(!bioExpanded)}
                className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#E8002D] hover:text-white transition-colors cursor-pointer"
              >
                {bioExpanded ? "Show Less" : "Read More"}
              </button>
            )}

            <div className="mt-6 pt-4 border-t border-white/5 text-xs text-[#8899a6] space-y-2.5">
              <div className="flex justify-between">
                <span>Date of Birth:</span>
                <span className="text-white font-medium">{new Date(driver.dateOfBirth).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
              </div>
              <div className="flex justify-between">
                <span>Active Rank:</span>
                <span className="text-[#E8002D] font-black">P{activeRank || "-"} in {latestYear} Standings</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Team-wise Performance & Results */}
        <div className="lg:col-span-8 space-y-6">

          {/* Team Wise Performance */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Team-Wise Performance
            </h3>

            {/* Tab switcher - grid 3 per row */}
            <div className="grid grid-cols-3 border-b border-white/10 mb-5">
              <button
                onClick={() => setTeamTab("wins")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "wins" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Wins</span>
              </button>
              <button
                onClick={() => setTeamTab("podiums")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "podiums" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Podiums</span>
              </button>
              <button
                onClick={() => setTeamTab("poles")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "poles" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Poles</span>
              </button>
              <button
                onClick={() => setTeamTab("points")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "points" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                <span>Points</span>
              </button>
              <button
                onClick={() => setTeamTab("shared")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "shared" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Shared</span>
              </button>
              <button
                onClick={() => setTeamTab("h2h")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  teamTab === "h2h" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>H2H</span>
              </button>
            </div>

            {/* Wins */}
            {teamTab === "wins" && (
              <div>
                {winsRanking.filter(([, s]) => s.wins > 0).length > 0 ? (
                  <div className="space-y-2">
                    {winsRanking.filter(([, s]) => s.wins > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      const teamColor = tm?.colorCode || "#E8002D";
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {tm?.name || constructorId}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.wins}</span>
                            <span className="text-[9px] text-[#8899a6] ml-1">{stats.wins === 1 ? "win" : "wins"}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No wins recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {teamTab === "podiums" && (
              <div>
                {podiumsRanking.filter(([, s]) => s.podiums > 0).length > 0 ? (
                  <div className="space-y-2">
                    {podiumsRanking.filter(([, s]) => s.podiums > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      const teamColor = tm?.colorCode || "#E8002D";
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {tm?.name || constructorId}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.podiums}</span>
                            <span className="text-[9px] text-[#8899a6] ml-1">{stats.podiums === 1 ? "podium" : "podiums"}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No podiums recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {teamTab === "poles" && (
              <div>
                {polesRanking.filter(([, s]) => s.poles > 0).length > 0 ? (
                  <div className="space-y-2">
                    {polesRanking.filter(([, s]) => s.poles > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      const teamColor = tm?.colorCode || "#E8002D";
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {tm?.name || constructorId}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.poles}</span>
                            <span className="text-[9px] text-[#8899a6] ml-1">{stats.poles === 1 ? "pole" : "poles"}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No poles recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Points */}
            {teamTab === "points" && (
              <div>
                {pointsRanking.filter(([, s]) => s.points > 0).length > 0 ? (
                  <div className="space-y-2">
                    {pointsRanking.filter(([, s]) => s.points > 0).map(([constructorId, stats]) => {
                      const tm = teamMap.get(constructorId);
                      const teamColor = tm?.colorCode || "#E8002D";
                      return (
                        <Link
                          key={constructorId}
                          to={`/teams/${constructorId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                              )}
                            </div>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {tm?.name || constructorId}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.points}</span>
                            <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No points recorded for this driver.</p>
                )}
              </div>
            )}

            {/* Shared Podiums */}
            {teamTab === "shared" && (
              <div>
                {sharedPodiumRanking.length > 0 ? (
                  <div className="space-y-2">
                    {sharedPodiumRanking.map(([driverId, count]) => {
                      const dr = allDrivers.find((d) => d.id === driverId);
                      const sharedConstructorId = allResults.find((r) => r.driverId === driverId && driverPodiumRaceIds.has(r.raceId))?.constructorId;
                      const tm = sharedConstructorId ? teamMap.get(sharedConstructorId) : undefined;
                      const teamColor = tm?.colorCode || "#E8002D";
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "40px" }}>
                            <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {count}
                            </span>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            {dr ? (
                              <>
                                <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                                  #{dr.permanentNumber} · {dr.code}
                                </span>
                                <div style={{ fontFamily: "var(--font-display)" }}>
                                  <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                  <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                </div>
                              </>
                            ) : (
                              <span className="text-sm text-[#67676D]">{driverId}</span>
                            )}
                          </div>

                          {dr?.imageUrlEven && (
                            <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                              <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No shared podiums recorded.</p>
                )}
              </div>
            )}

            {/* Head-to-Head vs Teammates */}
            {teamTab === "h2h" && (
              <div>
                {teammateRanking.length > 0 ? (
                  <div className="space-y-2">
                    {teammateRanking.map(([driverId, h2h], idx) => {
                      const dr = allDrivers.find((d) => d.id === driverId);
                      const tmConstructorId = allResults.find((r) => r.driverId === driverId)?.constructorId;
                      const tmTeam = tmConstructorId ? teamMap.get(tmConstructorId) : undefined;
                      const teamColor = tmTeam?.colorCode || "#E8002D";
                      const qualiTotal = h2h.qualifying.won + h2h.qualifying.lost;
                      const raceTotal = h2h.race.won + h2h.race.lost;
                      const qualiPct = qualiTotal > 0 ? Math.round((h2h.qualifying.won / qualiTotal) * 100) : 0;
                      const racePct = raceTotal > 0 ? Math.round((h2h.race.won / raceTotal) * 100) : 0;
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: teamColor,
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = teamColor;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {idx + 1}
                            </span>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            {dr ? (
                              <>
                                <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                                  #{dr.permanentNumber} · {dr.code}
                                </span>
                                <div style={{ fontFamily: "var(--font-display)" }}>
                                  <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                  <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                </div>
                              </>
                            ) : (
                              <span className="text-sm text-[#67676D]">{driverId}</span>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 flex items-center gap-3 pr-4">
                            <div className="text-right">
                              <div className="text-[9px] text-[#8899a6] uppercase tracking-wider leading-tight">Quali</div>
                              <div className="text-[11px] font-bold text-white tabular-nums">{h2h.qualifying.won}<span className="text-[#8899a6] font-normal">-</span>{h2h.qualifying.lost}</div>
                              <div className="text-[9px] text-[#67676D] tabular-nums">{qualiPct}%</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[9px] text-[#8899a6] uppercase tracking-wider leading-tight">Race</div>
                              <div className="text-[11px] font-bold text-[#E8002D] tabular-nums">{h2h.race.won}<span className="text-[#8899a6] font-normal">-</span>{h2h.race.lost}</div>
                              <div className="text-[9px] text-[#67676D] tabular-nums">{racePct}%</div>
                            </div>
                          </div>

                          {dr?.imageUrlEven && (
                            <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                              <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No teammate head-to-head data available.</p>
                )}
              </div>
            )}
          </div>

          {/* Teams */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Teams
            </h3>

            {currentTeamId && team && (
              <div className="mb-4">
                <span className="text-[9px] text-[#E8002D] uppercase tracking-widest font-bold mb-2 block">Current Team</span>
                <Link
                  to={`/teams/${team.id}`}
                  className="group flex items-center gap-3 relative overflow-hidden"
                  style={{
                    height: "68px",
                    backgroundColor: "#1E1E2A",
                    border: "1px solid #38383F",
                    borderLeftWidth: "4px",
                    borderLeftColor: team.colorCode || "#E8002D",
                  }}
                  onMouseEnter={(e) => {
                    const c = team.colorCode || "#E8002D";
                    (e.currentTarget as HTMLElement).style.borderColor = c;
                    (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                  }}
                  onMouseLeave={(e) => {
                    const c = team.colorCode || "#E8002D";
                    (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                    (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                  }}
                >
                  <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />
                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                    <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                      <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-full h-full object-contain" />
                    </div>
                  </div>
                  <div className="relative z-10 flex-1 min-w-0 pr-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                      {team.name}
                    </span>
                  </div>
                  <div className="relative z-10 shrink-0 pr-4 text-right">
                    <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{teamStats[team.id]?.points || 0}</span>
                    <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                  </div>
                </Link>
              </div>
            )}

            {previousTeams.length > 0 && (
              <div>
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-bold mb-2 block">Previous Teams</span>
                <div className="space-y-2">
                  {previousTeams.map((tid) => {
                    const tm = teamMap.get(tid);
                    const tc = tm?.colorCode || "#E8002D";
                    return (
                      <Link
                        key={tid}
                        to={`/teams/${tid}`}
                        className="group flex items-center gap-3 relative overflow-hidden"
                        style={{
                          height: "68px",
                          backgroundColor: "#1E1E2A",
                          border: "1px solid #38383F",
                          borderLeftWidth: "4px",
                          borderLeftColor: tc,
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLElement).style.borderColor = tc;
                          (e.currentTarget as HTMLElement).style.borderLeftColor = tc;
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                          (e.currentTarget as HTMLElement).style.borderLeftColor = tc;
                        }}
                      >
                        <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: tc }} />
                        <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                          <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                            {tm?.logoUrl ? (
                              <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-1.5 h-6" style={{ backgroundColor: tm?.colorCode || "#666" }} />
                            )}
                          </div>
                        </div>
                        <div className="relative z-10 flex-1 min-w-0 pr-3">
                          <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: tc, fontFamily: "var(--font-display)" }}>
                            {tm?.name || tid}
                          </span>
                        </div>
                        <div className="relative z-10 shrink-0 pr-4 text-right">
                          <span className="font-display font-black text-sm" style={{ color: tc }}>{teamStats[tid]?.points || 0}</span>
                          <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {!currentTeamId && previousTeams.length === 0 && (
              <p className="text-[#8899a6] text-xs text-center py-6">No team data available for this driver.</p>
            )}
          </div>

          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4 mb-6">
              <h2 className="font-display font-bold text-lg text-white uppercase flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#E8002D]" />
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
                        ? "bg-[#E8002D]/10 text-[#E8002D] border-[#E8002D]/30"
                        : "bg-black/40 text-[#8899a6] border-white/5 hover:border-white/20"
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
                    className="appearance-none bg-black/60 border border-white/10 text-white text-[10px] font-bold px-2.5 py-1.5 pr-7 focus:outline-none focus:border-[#E8002D]/50 cursor-pointer"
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
                    className="appearance-none bg-black/60 border border-white/10 text-white text-[10px] font-bold px-2.5 py-1.5 pr-7 focus:outline-none focus:border-[#E8002D]/50 cursor-pointer"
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
                    <tr className="border-b border-white/5 text-[#8899a6] uppercase tracking-wider pb-3">
                      <th className="py-3 px-2">Round</th>
                      <th className="py-3 px-3">Grand Prix</th>
                      <th className="py-3 px-2 text-center w-14">Grid</th>
                      <th className="py-3 px-2 text-center w-14 text-[#E8002D]">Pos</th>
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
                          <td className="py-4 px-2 text-[#8899a6] font-bold">
                            #{relatedRace?.round || "N/A"}
                          </td>
                          <td className="py-4 px-3 font-display">
                            {relatedRace ? (
                              <Link
                                to={`/races/${relatedRace.id}`}
                                className="font-semibold text-white hover:text-[#E8002D] transition-all"
                              >
                                {relatedRace.name}
                              </Link>
                            ) : (
                              <span className="text-[#8899a6]">Scheduled Race Run</span>
                            )}
                          </td>
                          <td className="py-4 px-2 text-center text-[#8899a6] font-mono">
                            {res.grid}
                          </td>
                          <td className="py-4 px-2 text-center font-bold">
                            <span className={`inline-block px-2 py-0.5 border ${
                              isWinner ? "bg-yellow-500/20 text-yellow-500 font-black border-yellow-500/10"
                              : isPodium ? "bg-white/10 text-white font-bold border-transparent"
                              : "text-[#8899a6]"
                            }`}>
                              {res.positionText}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-center text-[#E8002D] font-extrabold text-sm">
                            +{res.points}
                          </td>
                          <td className="py-4 px-3 text-[#8899a6] font-mono">
                            {res.fastestLapTime || "-"}
                          </td>
                          <td className="py-4 px-3 text-right text-[#8899a6] uppercase tracking-wider text-[10px]">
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
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E8002D]/20 text-[#E8002D] text-[7px] font-black" title="Fastest Lap">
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
                <h4 className="text-[#8899a6] font-medium">No results recorded in storage fallback database.</h4>
                <p className="text-[#8899a6] text-xs mt-1">This athlete has not actively participated in any finalized Grands Prix results records.</p>
              </div>
            )}
          </div>

          {/* Circuit Performance */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Performance
            </h3>

            {/* Circuit subtab switcher */}
            <div className="grid grid-cols-5 border-b border-white/10 mb-5">
              <button
                onClick={() => setCircuitTab("wins")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "wins" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                Wins
              </button>
              <button
                onClick={() => setCircuitTab("podiums")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "podiums" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                Podiums
              </button>
              <button
                onClick={() => setCircuitTab("poles")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "poles" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                Poles
              </button>
              <button
                onClick={() => setCircuitTab("favorites")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "favorites" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                Favorites
              </button>
              <button
                onClick={() => setCircuitTab("heatmap")}
                className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${
                  circuitTab === "heatmap" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                Heatmap
              </button>
            </div>

            {circuitRecords.length > 0 ? (
              <>
                {/* Wins by Circuit */}
                {circuitTab === "wins" && (
                  <div className="space-y-2">
                    {circuitRecords.filter((cr) => cr.wins > 0).length > 0 ? (
                      [...circuitRecords].filter((cr) => cr.wins > 0).sort((a, b) => b.wins - a.wins).map((cr) => (
                        renderCircuitRow(cr, "wins", cr.wins === 1 ? "win" : "wins", cr.wins > 0)
                      ))
                    ) : (
                      <p className="text-[#8899a6] text-xs text-center py-6">No wins recorded at any circuit.</p>
                    )}
                  </div>
                )}

                {/* Podiums by Circuit */}
                {circuitTab === "podiums" && (
                  <div className="space-y-2">
                    {circuitRecords.filter((cr) => cr.podiums > 0).length > 0 ? (
                      [...circuitRecords].filter((cr) => cr.podiums > 0).sort((a, b) => b.podiums - a.podiums).map((cr) => (
                        renderCircuitRow(cr, "podiums", cr.podiums === 1 ? "podium" : "podiums", cr.podiums > 0)
                      ))
                    ) : (
                      <p className="text-[#8899a6] text-xs text-center py-6">No podiums recorded at any circuit.</p>
                    )}
                  </div>
                )}

                {/* Poles by Circuit */}
                {circuitTab === "poles" && (
                  <div className="space-y-2">
                    {circuitRecords.filter((cr) => cr.poles > 0).length > 0 ? (
                      [...circuitRecords].filter((cr) => cr.poles > 0).sort((a, b) => b.poles - a.poles).map((cr) => (
                        renderCircuitRow(cr, "poles", cr.poles === 1 ? "pole" : "poles", cr.poles > 0)
                      ))
                    ) : (
                      <p className="text-[#8899a6] text-xs text-center py-6">No poles recorded at any circuit.</p>
                    )}
                  </div>
                )}

                {/* Top 5 Favorite Circuits */}
                {circuitTab === "favorites" && (
                  <div className="space-y-2">
                    {[...circuitRecords].sort((a, b) => b.points - a.points).slice(0, 5).map((cr, idx) => (
                      <Link
                        key={cr.circuitId}
                        to={`/circuits/${cr.circuitId}`}
                        className="group flex items-center gap-3 relative overflow-hidden"
                        style={{
                          height: "68px",
                          backgroundColor: "#1E1E2A",
                          border: "1px solid #38383F",
                          borderLeftWidth: "4px",
                          borderLeftColor: idx === 0 ? "#E8002D" : idx === 1 ? "#888" : "#38383F",
                        }}
                        onMouseEnter={(e) => {
                          const c = idx === 0 ? "#E8002D" : idx === 1 ? "#888" : "#38383F";
                          (e.currentTarget as HTMLElement).style.borderColor = c;
                          (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                        }}
                        onMouseLeave={(e) => {
                          const c = idx === 0 ? "#E8002D" : idx === 1 ? "#888" : "#38383F";
                          (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                          (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                        }}
                      >
                        <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: idx === 0 ? "#E8002D" : idx === 1 ? "#888" : "#38383F" }} />
                        <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                          <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>#{idx + 1}</span>
                        </div>
                        <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                          <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                            {cr.circuit?.imageUrl ? (
                              <img src={cr.circuit.imageUrl} alt={cr.circuit.name} className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-[#38383F]" />
                            )}
                          </div>
                        </div>
                        <div className="relative z-10 flex-1 min-w-0 pr-3">
                          <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ fontFamily: "var(--font-display)" }}>
                            {cr.circuit?.name || cr.circuitId}
                          </span>
                          {cr.circuit && (
                            <span className="text-[9px] text-[#8899a6]">{cr.circuit.locality}, {cr.circuit.country}</span>
                          )}
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] text-[#8899a6]">{cr.points} pts</span>
                            <span className="text-[9px] text-[#E8002D] font-bold">{cr.wins} {cr.wins === 1 ? "win" : "wins"}</span>
                            <span className="text-[9px] text-[#8899a6]">{cr.podiums} podiums</span>
                          </div>
                        </div>
                        <div className="relative z-10 shrink-0 pr-4 text-right">
                          <span className="font-display font-black text-sm" style={{ color: "#E8002D" }}>P{cr.bestFinish}</span>
                          <span className="text-[9px] text-[#8899a6] ml-1">best</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Track Heatmap */}
                {circuitTab === "heatmap" && (
                  <div>
                    <p className="text-[9px] text-[#8899a6] uppercase tracking-widest mb-4">All circuits ranked by points scored</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                      {[...circuitRecords].sort((a, b) => b.points - a.points).map((cr) => {
                        const maxPoints = circuitRecords.reduce((m, c) => Math.max(m, c.points), 0);
                        const intensity = maxPoints > 0 ? cr.points / maxPoints : 0;
                        const heatColor = intensity > 0.7 ? "#E8002D" : intensity > 0.4 ? "#E88800" : intensity > 0.1 ? "#888" : "#38383F";
                        return (
                          <Link
                            key={cr.circuitId}
                            to={`/circuits/${cr.circuitId}`}
                            className="flex flex-col items-center justify-center p-2 border text-center transition-all hover:border-[#E8002D]"
                            style={{
                              backgroundColor: `rgba(232, 0, 45, ${intensity * 0.15})`,
                              borderColor: heatColor,
                              minHeight: "72px",
                            }}
                          >
                            <span className="text-[9px] font-bold uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                              {cr.circuit?.name?.split(" ").pop() || cr.circuitId}
                            </span>
                            <span className="text-[8px] text-[#8899a6] mt-1">{cr.points} pts</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[#8899a6] text-xs text-center py-6">No circuit records available for this driver.</p>
            )}
          </div>

          {/* Statistics & Charts */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Statistics & Charts
            </h3>

            <div className="grid grid-cols-4 border-b border-white/10 mb-5">
              <button onClick={() => setAnalyticsTab("winsChart")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "winsChart" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"}`}>Wins</button>
              <button onClick={() => setAnalyticsTab("podiumsChart")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "podiumsChart" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"}`}>Podiums</button>
              <button onClick={() => setAnalyticsTab("champFinishes")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "champFinishes" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"}`}>Championship</button>
              <button onClick={() => setAnalyticsTab("teamDist")} className={`py-2 px-1 text-[9px] uppercase font-bold tracking-wider flex items-center justify-center transition-all cursor-pointer border-b-2 ${analyticsTab === "teamDist" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"}`}>Teams</button>
            </div>

            {seasonStats.length > 0 ? (
              <>
                {/* Wins Per Season Chart */}
                {analyticsTab === "winsChart" && (
                  <div>
                    <p className="text-[9px] text-[#8899a6] uppercase tracking-widest mb-4">Wins per season</p>
                    <div className="space-y-2">
                      {seasonStats.map(([season, stats]) => {
                        const maxWins = Math.max(...seasonStats.map(([, s]) => s.wins), 1);
                        const pct = (stats.wins / maxWins) * 100;
                        return (
                          <div key={season} className="flex items-center gap-3">
                            <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                            <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                              <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: stats.wins > 0 ? "#E8002D" : "#38383F" }} />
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
                    <p className="text-[9px] text-[#8899a6] uppercase tracking-widest mb-4">Podiums per season</p>
                    <div className="space-y-2">
                      {seasonStats.map(([season, stats]) => {
                        const maxPodiums = Math.max(...seasonStats.map(([, s]) => s.podiums), 1);
                        const pct = (stats.podiums / maxPodiums) * 100;
                        return (
                          <div key={season} className="flex items-center gap-3">
                            <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                            <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                              <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: stats.podiums > 0 ? "#E8002D" : "#38383F" }} />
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
                    <p className="text-[9px] text-[#8899a6] uppercase tracking-widest mb-4">Final championship position by season</p>
                    <div className="space-y-2">
                      {seasonFinishes.length > 0 ? (
                        seasonFinishes.map(({ season, position }) => {
                          const champion = position === 1;
                          const top3 = position <= 3;
                          const barColor = champion ? "#E8002D" : top3 ? "#888" : "#38383F";
                          const maxPos = Math.max(...seasonFinishes.map((f) => f.position), 1);
                          const pct = ((maxPos - position + 1) / maxPos) * 100;
                          return (
                            <div key={season} className="flex items-center gap-3">
                              <span className="text-[10px] font-bold text-white w-10 shrink-0 text-right">{season}</span>
                              <div className="flex-1 h-6 bg-black/40 border border-white/5 relative overflow-hidden">
                                <div className="h-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                              </div>
                              <span className="text-[11px] font-black shrink-0 w-8 text-left" style={{ color: champion ? "#E8002D" : "#fff" }}>P{position}</span>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-[#8899a6] text-xs text-center py-6">No championship data available.</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Team Career Distribution */}
                {analyticsTab === "teamDist" && (
                  <div>
                    <p className="text-[9px] text-[#8899a6] uppercase tracking-widest mb-4">Career distribution across teams</p>
                    <div className="space-y-2">
                      {Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points).map(([constructorId, stats]) => {
                        const tm = teamMap.get(constructorId);
                        const teamColor = tm?.colorCode || "#E8002D";
                        return (
                          <Link
                            key={constructorId}
                            to={`/teams/${constructorId}`}
                            className="group flex items-center gap-3 relative overflow-hidden"
                            style={{ height: "56px", backgroundColor: "#1E1E2A", border: "1px solid #38383F", borderLeftWidth: "4px", borderLeftColor: teamColor }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = teamColor; (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor; }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#38383F"; (e.currentTarget as HTMLElement).style.borderLeftColor = teamColor; }}
                          >
                            <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: teamColor }} />
                            <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "44px" }}>
                              {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-6 h-6 object-contain" /> : <div className="w-1.5 h-5" style={{ backgroundColor: teamColor }} />}
                            </div>
                            <div className="relative z-10 flex-1 min-w-0 pr-3">
                              <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{tm?.name || constructorId}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[9px] text-[#8899a6]">{stats.wins} wins</span>
                                <span className="text-[9px] text-[#8899a6]">{stats.podiums} podiums</span>
                                <span className="text-[9px] text-[#8899a6]">{stats.poles} poles</span>
                              </div>
                            </div>
                            <div className="relative z-10 shrink-0 pr-4 text-right">
                              <span className="font-display font-black text-sm" style={{ color: teamColor }}>{stats.points}</span>
                              <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[#8899a6] text-xs text-center py-6">No season data available for statistics.</p>
            )}
          </div>

          {/* Career Insights */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Career Insights
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {/* Best Circuit */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Best Circuit</span>
                {bestCircuit ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{bestCircuit.circuit?.name || bestCircuit.circuitId}</span>
                    <span className="text-[9px] text-[#E8002D] font-bold mt-1">{bestCircuit.wins}/{bestCircuit.starts} wins</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>

              {/* Worst Circuit */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Worst Circuit</span>
                {worstCircuit ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{worstCircuit.circuit?.name || worstCircuit.circuitId}</span>
                    <span className="text-[9px] text-[#8899a6] mt-1">Avg finish P{worstCircuit.starts > 0 ? Math.round(worstCircuit.bestFinish / worstCircuit.starts) : "-"}</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>

              {/* Favorite Team */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Favorite Team</span>
                {favoriteTeam ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{teamMap.get(favoriteTeam[0])?.name || favoriteTeam[0]}</span>
                    <span className="text-[9px] text-[#E8002D] font-bold mt-1">{favoriteTeam[1].points} pts</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>

              {/* Career Peak Season */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Peak Season</span>
                {careerPeakSeason ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{careerPeakSeason[0]}</span>
                    <span className="text-[9px] text-[#E8002D] font-bold mt-1">{careerPeakSeason[1].wins} wins</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>

              {/* Points by Team */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col col-span-2 sm:col-span-1">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Points by Team</span>
                <div className="flex-1 flex flex-col gap-1 mt-1">
                  {Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points).slice(0, 3).map(([tid, stats]) => {
                    const tm = teamMap.get(tid);
                    return (
                      <div key={tid} className="flex items-center justify-between">
                        <span className="text-[9px] text-white truncate max-w-[80px]" style={{ fontFamily: "var(--font-display)" }}>{tm?.name || tid}</span>
                        <span className="text-[9px] text-[#E8002D] font-bold">{stats.points}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Consistency Score */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Consistency</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{consistencyScore}%</span>
                <span className="text-[8px] text-[#8899a6] mt-0.5">points finish rate</span>
              </div>

              {/* Clutch Score */}
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Clutch Score</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{clutchWins}</span>
                <span className="text-[8px] text-[#8899a6] mt-0.5">wins from P{4}+</span>
              </div>
            </div>
          </div>

          {/* Streaks */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Streaks
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Longest Podium Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestPodiumStreak}</span>
                <span className="text-[8px] text-[#8899a6] mt-0.5">{longestPodiumStreak === 1 ? "race" : "races"}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Longest Win Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestWinStreak}</span>
                <span className="text-[8px] text-[#8899a6] mt-0.5">{longestWinStreak === 1 ? "race" : "races"}</span>
              </div>
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Longest Points Streak</span>
                <span className="text-xl font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{longestPointsStreak}</span>
                <span className="text-[8px] text-[#8899a6] mt-0.5">{longestPointsStreak === 1 ? "race" : "races"}</span>
              </div>
            </div>
          </div>

          {/* Rivalry */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Rivalry
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Most Frequent Rival</span>
                {mostFrequentRival ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                      {allDrivers.find((d) => d.id === mostFrequentRival[0])?.familyName || mostFrequentRival[0]}
                    </span>
                    <span className="text-[9px] text-[#8899a6] mt-1">{mostFrequentRival[1]} races</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Most Battles Against</span>
                {mostBattles ? (
                  <>
                    <span className="text-[11px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                      {allDrivers.find((d) => d.id === mostBattles[0])?.familyName || mostBattles[0]}
                    </span>
                    <span className="text-[9px] text-[#8899a6] mt-1">{mostBattles[1]} races</span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#8899a6]">--</span>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}


