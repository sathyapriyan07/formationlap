import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit as CircuitType, RaceResult, Race, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import { motion } from "motion/react";
import { Award, Trophy, MapPin, Calendar, Clock, Activity, RefreshCw, AlertTriangle, ArrowLeft, Layers, Flag, Star, Users, Zap, ChevronDown, ChevronUp } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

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
  const [teamTab, setTeamTab] = useState<"shared" | "h2h">("shared");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);
  const [resultFilter, setResultFilter] = useState<"career" | "season" | "team">("season");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [bioExpanded, setBioExpanded] = useState(false);


  const [showAllShared, setShowAllShared] = useState(false);
  const INITIAL_SHARED_ROWS = 5;
  const [expandedH2HRow, setExpandedH2HRow] = useState<string | null>(null);
  const [expandedOneTwoRow, setExpandedOneTwoRow] = useState<string | null>(null);
  const [expandedCircuitRow, setExpandedCircuitRow] = useState<string | null>(null);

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

  const driverTeams: { id: string; name: string; logoUrl?: string; colorCode?: string }[] = [...new Set(results.map((r) => r.constructorId))].map((cid: string) => {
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
  const driverTop2RaceIds = new Set<string>(results.filter((r) => r.position >= 1 && r.position <= 2).map((r) => r.raceId));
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

  // Recovery stats
  const recoveryValid = results.filter((r) => r.position > 0 && r.position < 999);
  const winsFromOutsideT10 = results.filter((r) => r.position === 1 && Number(r.grid) > 10).length;
  const podiumsFromOutsideT10 = results.filter((r) => r.position >= 1 && r.position <= 3 && Number(r.grid) > 10).length;
  let biggestGain: { grid: number; position: number; gain: number; raceId: string; raceName: string } | null = null;
  let totalPosGained = 0;
  let recoveryDrives = 0;
  for (const r of recoveryValid) {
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

  // Qualifying specialist stats
  const validGrids = results.filter((r) => Number(r.grid) > 0);
  const validGridsTotal = validGrids.length;
  const frontRow = validGrids.filter((r) => Number(r.grid) <= 2).length;
  const top3Starts = validGrids.filter((r) => Number(r.grid) <= 3).length;
  const top10Starts = validGrids.filter((r) => Number(r.grid) <= 10).length;
  const avgGridPos = validGridsTotal > 0 ? validGrids.reduce((s, r) => s + Number(r.grid), 0) / validGridsTotal : 0;

  // Racecraft stats
  const classifiedFinishes = results.filter((r) => r.position > 0 && r.position < 999);
  const classifiedTotal = classifiedFinishes.length;
  const racecraftAvgFinish = classifiedTotal > 0 ? classifiedFinishes.reduce((s, r) => s + r.position, 0) / classifiedTotal : 0;
  const racecraftAvgGrid = validGridsTotal > 0 ? validGrids.reduce((s, r) => s + Number(r.grid), 0) / validGridsTotal : 0;
  const posGained = validGrids.reduce((s, r) => s + Math.max(0, Number(r.grid) - r.position), 0);
  const posGainedPerRace = classifiedTotal > 0 ? posGained / classifiedTotal : 0;
  const pointsFinishesCount = results.filter((r) => r.points > 0).length;
  const top10FinishesCount = classifiedFinishes.filter((r) => r.position <= 10).length;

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
  const circuitStatsMap: Map<string, { starts: number; wins: number; podiums: number; poles: number; points: number; bestFinish: number; worstFinish: number; p2: number; p3: number; dnf: number; pointsFinishes: number }> = new Map();
  for (const r of results) {
    const circuitId = raceToCircuitMap.get(r.raceId);
    if (!circuitId) continue;
    if (!circuitStatsMap.has(circuitId)) {
      circuitStatsMap.set(circuitId, { starts: 0, wins: 0, podiums: 0, poles: 0, points: 0, bestFinish: 999, worstFinish: 0, p2: 0, p3: 0, dnf: 0, pointsFinishes: 0 });
    }
    const s = circuitStatsMap.get(circuitId)!;
    s.starts += 1;
    s.points += r.points;
    if (r.position === 1) s.wins += 1;
    if (r.position >= 1 && r.position <= 3) s.podiums += 1;
    if (Number(r.grid) === 1) s.poles += 1;
    if (r.position === 2) s.p2 += 1;
    if (r.position === 3) s.p3 += 1;
    if (r.position >= 999) s.dnf += 1;
    if (r.position < s.bestFinish) s.bestFinish = r.position;
    if (r.position < 999 && r.position > s.worstFinish) s.worstFinish = r.position;
    if (r.position <= 10) s.pointsFinishes += 1;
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
        <RefreshCw className="w-8 h-8 text-[#E10600] " />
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
      <div className="relative w-full min-h-[70vh] overflow-hidden flex items-end" style={{ backgroundColor: "#0E1215" }}>
        <img
          src={driver.bannerUrl || driver.imageUrl}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{ filter: "brightness(0.4) contrast(1.05)" }}
        />
        {/* Carbon fiber texture */}
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: `
            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.02) 3px, rgba(255,255,255,0.02) 4px),
            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.02) 3px, rgba(255,255,255,0.02) 4px)
          `,
        }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.7) 100%)" }} />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black to-transparent z-10" />

        {/* Team color accent stripe */}
        {team && (
          <div className="absolute bottom-0 left-0 right-0 z-10 h-0.5" style={{ backgroundColor: team.colorCode || "#E10600" }} />
        )}

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="flex items-center space-x-6">
              <div className="relative w-24 h-24 md:w-36 md:h-36 rounded-full overflow-hidden shrink-0 bg-[#111]" style={{ border: "2px solid rgba(255,255,255,0.1)" }}>
                <img
                  src={driver.poleImageUrl || driver.imageUrl}
                  alt={driver.familyName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="text-left">
                <Link to="/drivers" className="inline-flex items-center gap-1.5 text-[10px] text-[#A1A1AA] hover:text-white mb-2 uppercase tracking-widest transition-colors group">
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                  <span>Drivers Directory</span>
                </Link>
                <h1 className="font-display text-3xl md:text-6xl font-black text-white leading-none tracking-tight">
                  {driver.givenName}{" "}
                  <span className="uppercase text-white block md:inline">{driver.familyName}</span>
                </h1>
                <p className="text-[11px] tracking-widest text-[#A1A1AA] uppercase mt-2.5 flex items-center gap-2 font-semibold">
                  <span className="bg-[#E10600] text-white text-[9px] font-black px-1.5 py-0.5 leading-none">#{driver.permanentNumber}</span>
                  <span>{driver.code}</span>
                  <span className="w-1 h-1 rounded-full bg-[#A1A1AA]" />
                  {driver.nationalityImageUrl && <img src={driver.nationalityImageUrl} alt="" className="w-5 h-4 object-contain" />}
                  <span>{driver.nationality}</span>
                </p>
              </div>
            </div>

            {team && (
              <Link
                to={`/teams/${team.id}`}
                className="group flex items-center gap-3 rounded-[12px] overflow-hidden shrink-0 card-hover"
                style={{
                  border: "1px solid rgba(255,255,255,0.06)",
                  backgroundColor: "rgba(255,255,255,0.03)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E10600";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)";
                }}
              >
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-white/5 shrink-0">
                    <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-6 h-6 object-contain" />
                  </div>
                  <div>
                    <p className="text-[8px] text-[#A1A1AA] uppercase tracking-widest font-bold">Active Driver For</p>
                    <p className="text-[11px] font-black uppercase tracking-wider" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>
                      {team.name}
                    </p>
                  </div>
                </div>
              </Link>
            )}
          </div>

          {/* Driver Legacy Panel */}
          <div className="mt-8 flex flex-wrap gap-3">
            {/* First / Latest Win */}
            {firstWin && (
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>First Win</p>
                <Link to={`/races/${firstWin.id}`} className="text-xs font-bold text-white hover:text-[#E10600] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                  {firstWin.name}
                </Link>
                <p className="text-[9px] text-[#A1A1AA] mt-0.5">{firstWin.season}</p>
              </div>
            )}
            {lastWin && lastWin.id !== firstWin?.id && (
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>Latest Win</p>
                <Link to={`/races/${lastWin.id}`} className="text-xs font-bold text-white hover:text-[#E10600] transition-colors block mt-1 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                  {lastWin.name}
                </Link>
                <p className="text-[9px] text-[#A1A1AA] mt-0.5">{lastWin.season}</p>
              </div>
            )}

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
                <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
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
                            className="group relative flex items-center gap-1.5 px-2.5 py-1.5 border transition-colors rounded-[6px]"
                            style={{
                              borderColor: isCurrent ? tmColor : "rgba(255,255,255,0.06)",
                              backgroundColor: isCurrent ? `${tmColor}15` : "transparent",
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = tmColor;
                              (e.currentTarget as HTMLElement).style.backgroundColor = `${tmColor}20`;
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = isCurrent ? tmColor : "rgba(255,255,255,0.06)";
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
        
        {/* Right Column: Team-wise Performance & Results */}
        <div className="lg:col-span-12 space-y-6">

          {/* Current Season Stats */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>{selectedResultYear} Season Stats</span>
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3">
              {[
                ["Points", seasonPoints, "#E10600"],
                ["Wins", seasonWins, "#fbbf24"],
                ["Podiums", seasonPodiums, "#C4C4C4"],
                ["Poles", seasonPoles, "#E10600"],
                ["Races", seasonRacesEntered, "#A1A1AA"],
                ["Fastest Laps", seasonFastestLaps, "#A1A1AA"],
                ["Top 10s", seasonTop10s, "#A1A1AA"],
                ["Best Finish", seasonBestFinish < 999 ? `P${seasonBestFinish}` : "-", seasonBestFinish === 1 ? "#fbbf24" : "#A1A1AA"],
              ].map(([label, value, accentColor]) => (
                <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                  <p className="text-lg md:text-xl font-black tabular-nums leading-none" style={{ color: accentColor as string, fontFamily: "var(--font-display)" }}>{value}</p>
                  <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Team Wise Performance */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>Team-Wise Performance</span>
              </h3>
            </div>

            <div className="divide-y divide-white/[0.04]">
              {Object.entries(teamStats)
                .filter(([, s]) => s.wins > 0 || s.podiums > 0 || s.poles > 0 || s.points > 0)
                .sort(([, a], [, b]) => b.points - a.points)
                .map(([constructorId, stats]) => {
                  const tm = teamMap.get(constructorId);
                  const teamColor = tm?.colorCode || "#E10600";
                  return (
                    <div key={constructorId} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                      <Link to={`/teams/${constructorId}`} className="flex items-center gap-2 min-w-0 flex-1">
                        {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain shrink-0" /> : <div className="w-5 h-5 shrink-0 rounded-full" style={{ backgroundColor: teamColor }} />}
                        <span className="text-[11px] font-bold uppercase tracking-widest truncate" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{tm?.name || constructorId}</span>
                      </Link>
                      <div className="flex items-center gap-4 shrink-0">
                        {[
                          { label: "Wins", val: stats.wins },
                          { label: "Pod", val: stats.podiums },
                          { label: "Pol", val: stats.poles },
                          { label: "Pts", val: stats.points },
                        ].map((s) => (
                          <div key={s.label} className="text-center min-w-[32px]">
                            <p className="text-xs font-black tabular-nums leading-none" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>{s.val}</p>
                            <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">{s.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              {Object.entries(teamStats).filter(([, s]) => s.wins > 0 || s.podiums > 0 || s.poles > 0 || s.points > 0).length === 0 && (
                <div className="py-6 text-center text-[#A1A1AA] text-xs">No performance data recorded for this driver.</div>
              )}
            </div>

            {/* Tab Buttons */}
            <div className="flex border-b border-white/5">
              {(["shared", "h2h"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setTeamTab(tab)}
                  className={`px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest transition-all cursor-pointer ${
                    teamTab === tab
                      ? "text-[#E10600] border-b-2 border-[#E10600] -mb-px"
                      : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.02]"
                  }`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {tab === "shared" ? "Shared / 1-2" : "H2H"}
                </button>
              ))}
            </div>

            {(() => {
              if (teamTab === "shared") {
                // Build 1-2 details map
                const sharedTop2Details: Record<string, { raceId: string; myPos: number; partnerPos: number }[]> = {};
                for (const raceId of driverTop2RaceIds) {
                  const top2 = allResults.filter((r) => r.raceId === raceId && r.position >= 1 && r.position <= 2);
                  const myResult = top2.find((r) => r.driverId === id);
                  for (const pf of top2) {
                    if (pf.driverId === id) continue;
                    if (!sharedTop2Details[pf.driverId]) sharedTop2Details[pf.driverId] = [];
                    sharedTop2Details[pf.driverId].push({ raceId, myPos: myResult?.position || 0, partnerPos: pf.position });
                  }
                }
                // Merge all drivers that appear in either shared podiums or 1-2s
                const allDriverIds = [...new Set([...sharedPodiumRanking.map(([d]) => d), ...sharedTop2Ranking.map(([d]) => d)])];
                if (allDriverIds.length === 0) return (
                  <div className="py-8 text-center">
                    <Users className="w-6 h-6 text-gray-600 mx-auto mb-2" />
                    <p className="text-[#A1A1AA] text-xs">No shared podiums or 1-2 finishes recorded.</p>
                  </div>
                );
                const merged = allDriverIds
                  .map((driverId) => ({
                    driverId,
                    shared: sharedPodiumCounts[driverId] || 0,
                    onetwo: sharedTop2Counts[driverId] || 0,
                    details: sharedTop2Details[driverId] || [],
                  }))
                  .sort((a, b) => b.shared - a.shared || b.onetwo - a.onetwo);
                const visible = merged.slice(0, showAllShared ? undefined : INITIAL_SHARED_ROWS);
                return (
                  <div>
                    {/* Card list */}
                    <div className="divide-y divide-white/[0.04]">
                      {visible.map((row, idx) => {
                        const dr = allDrivers.find((d) => d.id === row.driverId);
                        const isExpanded = expandedOneTwoRow === row.driverId;
                        const myP1 = row.details.filter((d) => d.myPos === 1).length;
                        const myP2 = row.details.filter((d) => d.myPos === 2).length;
                        const partnerP1 = row.details.filter((d) => d.partnerPos === 1).length;
                        const partnerP2 = row.details.filter((d) => d.partnerPos === 2).length;
                        return (
                          <div key={row.driverId} className="cursor-pointer"
                            onClick={() => row.onetwo > 0 && setExpandedOneTwoRow(isExpanded ? null : row.driverId)}
                          >
                            <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors">
                              <span className="text-sm font-black tabular-nums w-6 shrink-0 text-center leading-none" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                              <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden bg-[#1A1A22]">
                                {(dr?.poleImageUrl || dr?.imageUrl) && (
                                  <img src={dr.poleImageUrl || dr.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link to={`/drivers/${row.driverId}`} className="text-sm font-black uppercase text-white group-hover:text-[#E10600] transition-colors truncate" style={{ fontFamily: "var(--font-display)" }} onClick={(e) => e.stopPropagation()}>
                                  {dr ? dr.familyName : row.driverId}
                                </Link>
                              </div>
                              <div className="text-right min-w-[48px]">
                                <p className="text-sm font-black tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>{row.shared || "—"}</p>
                                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Shared</p>
                              </div>
                              <div className="text-right min-w-[48px]">
                                <p className="text-sm font-black tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>{row.onetwo || "—"}</p>
                                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">1-2</p>
                              </div>
                              <div className="w-6 shrink-0 text-right">
                                {row.onetwo > 0 && (isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-[#E10600]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />)}
                              </div>
                            </div>
                            {isExpanded && (
                              <div className="border-t border-white/5 px-4 py-3 ml-[72px]">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA] block mb-1.5" style={{ fontFamily: "var(--font-display)" }}>{driver?.familyName || "Driver"}</span>
                                    <div className="flex items-center gap-3">
                                      <div>
                                        <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">P1</span>
                                        <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{myP1}</p>
                                      </div>
                                      <div>
                                        <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">P2</span>
                                        <p className="text-sm font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{myP2}</p>
                                      </div>
                                    </div>
                                  </div>
                                  <div>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA] block mb-1.5" style={{ fontFamily: "var(--font-display)" }}>{dr?.familyName || row.driverId}</span>
                                    <div className="flex items-center gap-3">
                                      <div>
                                        <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">P1</span>
                                        <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{partnerP1}</p>
                                      </div>
                                      <div>
                                        <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">P2</span>
                                        <p className="text-sm font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{partnerP2}</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {merged.length > INITIAL_SHARED_ROWS && (
                      <button
                        onClick={() => setShowAllShared(!showAllShared)}
                        className="flex items-center justify-center gap-1.5 mx-auto mt-3 px-4 py-2 rounded-[12px] border text-[9px] font-bold uppercase tracking-widest transition-all cursor-pointer"
                        style={{ borderColor: "rgba(255,255,255,0.06)", color: "#A1A1AA" }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#E10600"; (e.currentTarget as HTMLElement).style.color = "#fff"; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; (e.currentTarget as HTMLElement).style.color = "#A1A1AA"; }}
                      >
                        {showAllShared ? "Show Less" : `Show All (${merged.length})`}
                        <ChevronDown className={`w-3 h-3 transition-transform ${showAllShared ? "rotate-180" : ""}`} />
                      </button>
                    )}
                  </div>
                );
              }
              if (teamTab === "h2h") {
                if (teammateRanking.length === 0) return (
                  <div className="py-8 text-center">
                    <Users className="w-6 h-6 text-gray-600 mx-auto mb-2" />
                    <p className="text-[#A1A1AA] text-xs">No teammate head-to-head data available.</p>
                  </div>
                );
                return (
                  <div>
                    <div className="divide-y divide-white/[0.04]">
                      {teammateRanking.map(([driverId, h2h]) => {
                        const dr = allDrivers.find((d) => d.id === driverId);
                        const sharedConstructorId = allResults.find((ar) => ar.driverId === driverId && results.some((r) => r.raceId === ar.raceId && r.constructorId === ar.constructorId))?.constructorId;
                        const tmTeam = sharedConstructorId ? teamMap.get(sharedConstructorId) : undefined;
                        const teamColor = tmTeam?.colorCode || "#E10600";
                        const qualiTotal = h2h.qualifying.won + h2h.qualifying.lost;
                        const raceTotal = h2h.race.won + h2h.race.lost;
                        const qualiPct = qualiTotal > 0 ? Math.round((h2h.qualifying.won / qualiTotal) * 100) : 0;
                        const racePct = raceTotal > 0 ? Math.round((h2h.race.won / raceTotal) * 100) : 0;
                        const isExpanded = expandedH2HRow === driverId;
                        return (
                          <div key={driverId} className="cursor-pointer"
                            onClick={() => setExpandedH2HRow(isExpanded ? null : driverId)}
                          >
                            <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                              <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden bg-[#1A1A22]">
                                {(dr?.poleImageUrl || dr?.imageUrl) && (
                                  <img src={dr.poleImageUrl || dr.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <Link to={`/drivers/${driverId}`} className="text-sm font-black uppercase text-white group-hover:text-[#E10600] transition-colors truncate" style={{ fontFamily: "var(--font-display)" }} onClick={(e) => e.stopPropagation()}>
                                  {dr ? dr.familyName : driverId}
                                </Link>
                              </div>
                              <div className="text-right min-w-[48px]">
                                <p className="text-sm font-black tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>{h2h.qualifying.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.qualifying.lost}</p>
                                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Quali</p>
                              </div>
                              <div className="text-right min-w-[48px]">
                                <p className="text-sm font-black tabular-nums leading-none text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{h2h.race.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.race.lost}</p>
                                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Race</p>
                              </div>
                              <div className="w-6 shrink-0 text-right">
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-[#E10600]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />}
                              </div>
                            </div>
                            {isExpanded && (
                              <div className="border-t border-white/5 px-4 py-3 ml-[52px]">
                                <div className="flex items-center gap-6">
                                  <div>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Qualifying %</span>
                                    <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{qualiPct}%</p>
                                  </div>
                                  <div>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Race %</span>
                                    <p className="text-sm font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{racePct}%</p>
                                  </div>
                                  <div>
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Races Together</span>
                                    <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{qualiTotal}</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* Teams */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>Teams</span>
              </h3>
            </div>

            {currentTeamId || previousTeams.length > 0 ? (
              <div className="divide-y divide-white/[0.04]">
                {currentTeamId && team && (
                  <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors" style={{ borderLeft: `3px solid ${team.colorCode || "#E10600"}` }}>
                    <Link to={`/teams/${team.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden bg-white/5 flex items-center justify-center">
                        <img src={team.logoUrl || team.imageUrl} alt={team.name} className="w-6 h-6 object-contain" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[8px] text-[#E10600] uppercase tracking-widest font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>Current</span>
                        <span className="text-sm font-black uppercase tracking-wider truncate" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{team.name}</span>
                      </div>
                    </Link>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-black tabular-nums leading-none" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{teamStats[team.id]?.points || 0}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">PTS</p>
                    </div>
                  </div>
                )}
                {previousTeams.map((tid) => {
                  const tm = teamMap.get(tid);
                  const tc = tm?.colorCode || "#E10600";
                  return (
                    <div key={tid} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors" style={{ borderLeft: `3px solid ${tc}` }}>
                      <Link to={`/teams/${tid}`} className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 shrink-0 rounded-full overflow-hidden bg-white/5 flex items-center justify-center">
                          {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-6 h-6 object-contain" /> : <div className="w-6 h-6 rounded-full" style={{ backgroundColor: tc }} />}
                        </div>
                        <div className="min-w-0">
                          <span className="text-[8px] text-[#A1A1AA] uppercase tracking-widest font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>Previous</span>
                          <span className="text-sm font-black uppercase tracking-wider truncate block" style={{ color: tc, fontFamily: "var(--font-display)" }}>{tm?.name || tid}</span>
                        </div>
                      </Link>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-black tabular-nums leading-none" style={{ color: tc, fontFamily: "var(--font-display)" }}>{teamStats[tid]?.points || 0}</p>
                        <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">PTS</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center">
                <Users className="w-6 h-6 text-gray-600 mx-auto mb-2" />
                <p className="text-[#A1A1AA] text-xs">No team data available for this driver.</p>
              </div>
            )}
          </div>

          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Results Log</span>
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Filter Buttons */}
                {(["career", "season", "team"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setResultFilter(mode)}
                    className={`text-[9px] uppercase font-bold tracking-wider px-3 py-1.5 border rounded-[12px] transition-all cursor-pointer ${
                      resultFilter === mode
                        ? "text-[#E10600] border-[#E10600]/40"
                        : "text-[#A1A1AA] border-white/5 hover:border-white/20"
                    }`}
                  >
                    {mode === "career" ? "Career" : mode === "season" ? "Season" : "Team"}
                  </button>
                ))}

                {/* Season dropdown */}
                {resultFilter === "season" && resultYears.length > 1 && (
                  <SearchableSelect
                    value={String(selectedResultYear)}
                    onChange={(v) => setSelectedResultYear(Number(v))}
                    options={resultYears.map((y) => ({ value: String(y), label: String(y) }))}
                    className="w-28"
                  />
                )}

                {/* Team dropdown */}
                {resultFilter === "team" && driverTeams.length > 1 && (
                  <SearchableSelect
                    value={selectedTeamId}
                    onChange={(v) => setSelectedTeamId(v)}
                    options={driverTeams.map((t) => ({ value: t.id, label: t.name }))}
                    className="w-48"
                  />
                )}
              </div>
            </div>

            {filteredResults.length > 0 ? (
              <div className="divide-y divide-white/[0.04]">
                {[...filteredResults].sort((a, b) => {
                  const ra = races.find((r) => r.id === a.raceId);
                  const rb = races.find((r) => r.id === b.raceId);
                  if (resultFilter === "career") {
                    return (ra?.season || 0) - (rb?.season || 0) || (ra?.round || 0) - (rb?.round || 0);
                  }
                  return (ra?.round || 0) - (rb?.round || 0);
                }).map((res) => {
                  const relatedRace = races.find((r) => r.id === res.raceId);
                  const teamInfo = constructors.find((c) => c.id === res.constructorId);
                  const teamColor = teamInfo?.colorCode || "#E10600";
                  const posChange = res.grid > 0 && res.position < 999 ? res.grid - res.position : null;
                  const isFastestLap = Number(res.fastestLapRank) === 1;
                  const currentDriver = allDrivers.find((d) => d.id === id);
                  const podiumColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                  const posColor = res.position <= 3 ? podiumColors[res.position - 1] : res.position < 999 ? "#A1A1AA" : "#EF4444";

                  return (
                    <div key={res.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors" style={{ borderLeft: `3px solid ${teamColor}` }}>
                      {/* Pos */}
                      <div className="w-8 shrink-0 text-center">
                        <span className="text-sm font-black tabular-nums leading-none" style={{ color: posColor, fontFamily: "var(--font-display)" }}>
                          {res.position < 999 ? res.position : res.positionText || "DNF"}
                        </span>
                      </div>
                      {/* Pos change */}
                      <div className="w-8 shrink-0 text-center">
                        {posChange !== null ? (
                          <span className={`text-[10px] font-bold ${posChange > 0 ? "text-green-500" : posChange < 0 ? "text-red-500" : "text-gray-500"}`}>
                            {posChange > 0 ? `▲${posChange}` : posChange < 0 ? `▼${Math.abs(posChange)}` : "—"}
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#A1A1AA]">—</span>
                        )}
                      </div>
                      {/* Driver headshot */}
                      <div className="w-9 h-9 shrink-0 rounded-full overflow-hidden bg-[#1A1A22]">
                        {(currentDriver?.poleImageUrl || currentDriver?.imageUrl) && (
                          <img src={currentDriver.poleImageUrl || currentDriver.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                        )}
                      </div>
                      {/* Grand Prix */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {relatedRace ? (
                            <Link to={`/races/${relatedRace.id}`} className="text-[11px] font-bold text-white hover:text-[#E10600] transition-colors truncate" style={{ fontFamily: "var(--font-display)" }}>
                              {relatedRace.name}
                            </Link>
                          ) : (
                            <span className="text-[11px] text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Unknown Race</span>
                          )}
                          {isFastestLap && (
                            <span className="text-[7px] bg-yellow-500/20 text-yellow-500 font-bold px-1 rounded-[4px] uppercase leading-none py-1 shrink-0" style={{ fontFamily: "var(--font-display)" }}>FL</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {relatedRace?.round && (
                            <span className="text-[8px] text-[#A1A1AA]">R{relatedRace.round}</span>
                          )}
                          {resultFilter !== "season" && relatedRace?.season && (
                            <span className="text-[8px] text-[#A1A1AA]">{relatedRace.season}</span>
                          )}
                          <Link to={`/teams/${res.constructorId}`} className="flex items-center gap-1" title={teamInfo?.name}>
                            {teamInfo?.logoUrl ? (
                              <img src={teamInfo.logoUrl} alt={teamInfo.name} className="w-3 h-3 object-contain inline-block" />
                            ) : (
                              <div className="w-3 h-3 rounded-full inline-block shrink-0" style={{ backgroundColor: teamColor }} />
                            )}
                          </Link>
                        </div>
                      </div>
                      {/* Grid */}
                      <div className="shrink-0 text-center min-w-[20px]">
                        <p className="text-[10px] font-black tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>{res.grid > 0 ? res.grid : "—"}</p>
                        <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Grid</p>
                      </div>
                      {/* Time / Status */}
                      <div className="shrink-0 text-right min-w-[60px]">
                        {res.time ? (
                          <p className="text-[10px] text-gray-400 font-mono leading-tight truncate max-w-[60px]">{res.time}</p>
                        ) : null}
                        {res.status ? (
                          <p className="text-[7px] text-gray-500 uppercase tracking-wider truncate max-w-[60px] leading-tight">{res.status}</p>
                        ) : null}
                      </div>
                      {/* Pts */}
                      <div className="shrink-0 text-right min-w-[40px]">
                        <p className="text-xs font-black tabular-nums leading-none" style={{ color: "#E10600", fontFamily: "var(--font-display)" }}>{res.points > 0 ? `+${res.points}` : res.points}</p>
                        <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">PTS</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center">
                <Activity className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-[#A1A1AA] text-xs">No results recorded for this driver.</p>
              </div>
            )}
          </div>

          {/* Circuit Performance */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h2 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Circuit Performance</span>
              </h2>
            </div>

            {circuitRecords.length > 0 ? (
              <div className="divide-y divide-white/[0.04]">
                {circuitRecords.map((cr) => {
                  const isExpanded = expandedCircuitRow === cr.circuitId;
                  return (
                    <div key={cr.circuitId}>
                      <div
                        className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors cursor-pointer"
                        onClick={() => setExpandedCircuitRow(isExpanded ? null : cr.circuitId)}
                      >
                        <div className="flex-1 min-w-0">
                          <Link to={`/circuits/${cr.circuitId}`} className="text-[11px] font-bold text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }} onClick={(e) => e.stopPropagation()}>
                            {cr.circuit?.name || cr.circuitId}
                          </Link>
                          {cr.circuit?.locality && (
                            <p className="text-[8px] text-[#A1A1AA] mt-0.5">{cr.circuit.locality}{cr.circuit.country ? `, ${cr.circuit.country}` : ""}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-center min-w-[24px]">
                            <p className="text-xs font-black tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>{cr.starts}</p>
                            <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Races</p>
                          </div>
                          <div className="text-center min-w-[24px]">
                            <p className="text-xs font-black tabular-nums leading-none" style={{ color: cr.wins > 0 ? "#fbbf24" : "#A1A1AA", fontFamily: "var(--font-display)" }}>{cr.wins}</p>
                            <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Wins</p>
                          </div>
                          <div className="text-center min-w-[24px]">
                            <p className="text-xs font-black tabular-nums leading-none" style={{ color: cr.podiums > 0 ? "#C4C4C4" : "#A1A1AA", fontFamily: "var(--font-display)" }}>{cr.podiums}</p>
                            <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Pod</p>
                          </div>
                          <div className="text-center min-w-[24px]">
                            <p className="text-xs font-black tabular-nums leading-none" style={{ color: cr.poles > 0 ? "#E10600" : "#A1A1AA", fontFamily: "var(--font-display)" }}>{cr.poles}</p>
                            <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Pol</p>
                          </div>
                          <div className="text-center min-w-[32px]">
                            <p className="text-xs font-black tabular-nums leading-none" style={{ color: "#E10600", fontFamily: "var(--font-display)" }}>{cr.points > 0 ? `+${cr.points}` : cr.points}</p>
                            <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] mt-0.5">Pts</p>
                          </div>
                          <div className="shrink-0">
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-[#E10600]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />}
                          </div>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="border-t border-white/5 px-4 py-3 ml-0">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                              ["Best Finish", `P${cr.bestFinish}`, cr.bestFinish === 1 ? "#fbbf24" : "#fff"],
                              ["Worst Finish", cr.worstFinish > 0 ? `P${cr.worstFinish}` : "—", "#A1A1AA"],
                              ["P2", cr.p2, "#C4C4C4"],
                              ["P3", cr.p3, "#CD7F32"],
                              ["DNF", cr.dnf, "#EF4444"],
                              ["Pts Finishes", cr.pointsFinishes, "#3B82F6"],
                              ["Avg Pts/Race", cr.starts > 0 ? (cr.points / cr.starts).toFixed(1) : "0.0", "#E10600"],
                              ["Win Rate", cr.starts > 0 ? `${Math.round((cr.wins / cr.starts) * 100)}%` : "0%", "#22C55E"],
                            ].map(([label, value, color]) => (
                              <div key={label as string} className="rounded-[12px] border p-2 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                                <p className="text-xs font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                                <p className="text-[6px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center">
                <MapPin className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-[#A1A1AA] text-xs">No circuit performance data available for this driver.</p>
              </div>
            )}
          </div>


          {/* Career Insights */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>Career Insights</span>
              </h3>
            </div>
            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Best Circuit */}
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1.5" style={{ fontFamily: "var(--font-display)" }}>Best Circuit</p>
                {bestCircuit ? (
                  <>
                    <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{bestCircuit.circuit?.name || bestCircuit.circuitId}</p>
                    <p className="text-[10px] text-[#22C55E] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{bestCircuit.wins}/{bestCircuit.starts} wins</p>
                  </>
                ) : (
                  <p className="text-xs text-[#A1A1AA]">--</p>
                )}
              </div>

              {/* Worst Circuit */}
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1.5" style={{ fontFamily: "var(--font-display)" }}>Worst Circuit</p>
                {worstCircuit ? (
                  <>
                    <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{worstCircuit.circuit?.name || worstCircuit.circuitId}</p>
                    <p className="text-[10px] text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Avg finish P{worstCircuit.starts > 0 ? Math.round(worstCircuit.bestFinish / worstCircuit.starts) : "-"}</p>
                  </>
                ) : (
                  <p className="text-xs text-[#A1A1AA]">--</p>
                )}
              </div>

              {/* Favorite Team */}
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1.5" style={{ fontFamily: "var(--font-display)" }}>Favorite Team</p>
                {favoriteTeam ? (
                  <>{(() => { const tm = teamMap.get(favoriteTeam[0]); return (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 shrink-0 rounded-full overflow-hidden bg-white/5 flex items-center justify-center">
                        {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-5 h-5 object-contain" /> : <div className="w-5 h-5 rounded-full" style={{ backgroundColor: tm?.colorCode || "#E10600" }} />}
                      </div>
                      <div>
                        <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{tm?.name || favoriteTeam[0]}</p>
                        <p className="text-[9px] text-[#E10600] font-bold mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{favoriteTeam[1].points} pts</p>
                      </div>
                    </div>
                  ); })()}</>
                ) : (
                  <p className="text-xs text-[#A1A1AA]">--</p>
                )}
              </div>

              {/* Career Peak Season */}
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1.5" style={{ fontFamily: "var(--font-display)" }}>Peak Season</p>
                {careerPeakSeason ? (
                  <>
                    <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{careerPeakSeason[0]}</p>
                    <p className="text-[10px] text-[#fbbf24] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{careerPeakSeason[1].wins} wins</p>
                  </>
                ) : (
                  <p className="text-xs text-[#A1A1AA]">--</p>
                )}
              </div>

              {/* Points by Team */}
              <div className="rounded-[12px] border p-3 sm:col-span-2" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Points by Team</p>
                <div className="flex flex-col gap-1.5">
                  {Object.entries(teamStats).sort(([, a], [, b]) => b.points - a.points).slice(0, 3).map(([tid, stats]) => {
                    const tm = teamMap.get(tid);
                    return (
                      <div key={tid} className="flex items-center gap-2">
                        <div className="w-6 h-6 shrink-0 rounded-full overflow-hidden bg-white/5 flex items-center justify-center">
                          {tm?.logoUrl ? <img src={tm.logoUrl} alt={tm.name} className="w-4 h-4 object-contain" /> : <div className="w-4 h-4 rounded-full" style={{ backgroundColor: tm?.colorCode || "#E10600" }} />}
                        </div>
                        <span className="text-[11px] font-bold text-white truncate flex-1" style={{ fontFamily: "var(--font-display)" }}>{tm?.name || tid}</span>
                        <span className="text-[11px] font-black text-[#E10600]" style={{ fontFamily: "var(--font-display)" }}>{stats.points}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-white/5 p-3 grid grid-cols-2 gap-2">
              {/* Consistency Score */}
              <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-lg font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{consistencyScore}%</p>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Consistency</p>
                <p className="text-[6px] text-[#A1A1AA] mt-0.5">points finish rate</p>
              </div>

              {/* Clutch Score */}
              <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <p className="text-lg font-black text-[#22C55E] leading-none" style={{ fontFamily: "var(--font-display)" }}>{clutchWins}</p>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Clutch Score</p>
                <p className="text-[6px] text-[#A1A1AA] mt-0.5">wins from P{4}+</p>
              </div>
            </div>
          </div>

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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Championship Performance</span>
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-2 p-3">
                  <div className="rounded-[12px] border p-3 text-center sm:col-span-2" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                    <p className="text-xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{runnerUps}</p>
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Runner-Up Finishes</p>
                  </div>
                  <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                    <p className="text-xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{top3Finishes}</p>
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Top 3 Finishes</p>
                    <p className="text-[7px] text-[#71717A] mt-0.5">{seasonsRaced > 0 ? Math.round((top3Finishes / seasonsRaced) * 100) : 0}% rate</p>
                  </div>
                  <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                    <p className="text-xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{seasonsLed}</p>
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Seasons Led WDC</p>
                  </div>
                  <div className="rounded-[12px] border p-3 text-center sm:col-span-2" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                    <p className="text-xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{roundsLed}</p>
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>Rounds Led WDC</p>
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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Driver DNA</span>
                  </h3>
                </div>
                <div className="flex flex-col md:flex-row items-start gap-6 p-4">
                  <svg viewBox="0 0 240 240" className="w-64 h-64 shrink-0 mx-auto md:mx-0">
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
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                    {scores.map((s) => (
                      <div key={s.label} className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>{s.label}</span>
                          <span className="text-sm font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: s.color }}>{s.value}</span>
                        </div>
                        <div className="w-full h-1.5 bg-black/60 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${s.value}%`, backgroundColor: s.color }} />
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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Hall of Fame</span>
                  </h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3">
                  {ranks.map((r) => (
                    <div key={r.label} className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>All-Time {r.label}</p>
                      <p className="text-2xl font-black mt-1" style={{ fontFamily: "var(--font-display)", color: r.color }}>
                        #{r.rank}
                      </p>
                      <p className="text-[8px] text-[#71717A] mt-0.5">{r.value} &middot; {totalDrivers} drivers</p>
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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Race Achievement Hub</span>
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3">
                  {achievements.map((a) => (
                    <div key={a.label} className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-xl sm:text-2xl font-black leading-none" style={{ fontFamily: "var(--font-display)", color: a.color }}>{a.value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1.5" style={{ fontFamily: "var(--font-display)" }}>{a.label}</p>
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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Season Records</span>
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3">
                  {[
                    { label: "Best Season", season: best[0], points: best[1].points, suffix: "pts", color: "#22C55E" },
                    { label: "Worst Season", season: worst[0], points: worst[1].points, suffix: "pts", color: "#EF4444" },
                    { label: "Most Wins in a Season", season: mostWins[0], points: mostWins[1].wins, suffix: "wins", color: "#fbbf24" },
                    { label: "Most Podiums in a Season", season: mostPodiums[0], points: mostPodiums[1].podiums, suffix: "podiums", color: "#C4C4C4" },
                    { label: "Most Poles in a Season", season: mostPoles[0], points: mostPoles[1].poles, suffix: "poles", color: "#E10600" },
                    { label: "Most Points in a Season", season: mostPoints[0], points: mostPoints[1].points, suffix: "pts", color: "#E10600" },
                    { label: "Most Fastest Laps in a Season", season: mostFLs[0], points: mostFLs[1].fastestLaps, suffix: "fastest laps", color: "#A855F7" },
                  ].map((rec) => (
                    <div key={rec.label} className="rounded-[12px] border p-2.5" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>{rec.label}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: rec.color }}>{rec.points}</span>
                        <span className="text-[8px] text-[#71717A] font-normal normal-case">{rec.suffix}</span>
                        <span className="text-[9px] text-[#A1A1AA] font-normal ml-auto">{rec.season}</span>
                      </div>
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
              <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <div className="p-3 border-b border-white/5">
                  <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-[#E10600]" />
                    <span>Career Milestones</span>
                  </h3>
                </div>
                <div className="relative pl-5 p-3">
                  <div className="absolute left-[10px] top-3 bottom-3 w-px bg-white/10" />
                  <div className="space-y-0">
                    {out.map((m, i) => {
                      const isFirst = m.label.startsWith("First");
                      const isLast = m.label.startsWith("Last") || m.label.startsWith("Latest");
                      const isMilestone = !isFirst && !isLast;
                      const dotColor = isMilestone ? "#E10600" : isFirst ? "#22C55E" : "#3B82F6";
                      return (
                        <Link key={`${m.label}-${m.raceId}`} to={`/races/${m.raceId}`} className="relative flex items-start gap-3 py-2.5 group">
                          <div className="absolute left-[-18px] top-[13px] w-[11px] h-[11px] rounded-full border-2 border-black shrink-0" style={{ backgroundColor: dotColor }} />
                          <div className="flex-1 min-w-0">
                            <span className="block text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>{m.label}</span>
                            <span className="block text-[8px] text-[#A1A1AA] mt-0.5 truncate">{m.raceName}</span>
                            <span className="block text-[7px] text-[#71717A] uppercase tracking-wider mt-0.5">{m.season} &middot; Round #{m.round}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Rivalries Hub — Driver Battles Centre */}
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
            const driverPhoto = (did: string) => allDrivers.find((d) => d.id === did)?.poleImageUrl || allDrivers.find((d) => d.id === did)?.imageUrlEven || allDrivers.find((d) => d.id === did)?.imageUrl;
            const driverGiven = (did: string) => allDrivers.find((d) => d.id === did)?.givenName || "";
            const driverFamily = (did: string) => allDrivers.find((d) => d.id === did)?.familyName || did;
            const h2hTotal = greatestRival.won + greatestRival.lost;
            const h2hWinRate = h2hTotal > 0 ? Math.round((greatestRival.won / h2hTotal) * 100) : 50;
            const intensityScore = Math.min(100, Math.round(
              (greatestRival.battles * 3) + (greatestRival.races * 0.5) + Math.min(greatestRival.won, greatestRival.lost) * 2 + Math.max(0, 10 - greatestRival.avgGap) * 5
            ));
            const intensityLabel = intensityScore >= 80 ? "Legendary" : intensityScore >= 60 ? "Historic" : intensityScore >= 40 ? "Iconic" : "Notable";

            const rivalCategories = [
              { label: "Greatest Rival", data: greatestRival, sub: `${greatestRival.battles} close battles`, icon: "Zap" as const, accent: "#E10600" },
              { label: "Closest Rival", data: closestRival, sub: closestRival ? `${closestRival.avgGap.toFixed(1)} avg gap` : "", icon: "Star" as const, accent: "#00E800" },
              { label: "Most Faced", data: mostFaced, sub: `${mostFaced.races} races together`, icon: "Calendar" as const, accent: "#3B82F6" },
              { label: "Most Defeated", data: mostDefeated, sub: `${mostDefeated.won} times beaten`, icon: "Trophy" as const, accent: "#FFD700" },
              { label: "Most Defeated By", data: mostDefeatedBy, sub: `${mostDefeatedBy.lost} times lost`, icon: "Activity" as const, accent: "#FF8C00" },
            ].filter((c) => c.data);

            const iconMap = { Zap, Star, Calendar, Trophy, Activity, Award, Users, Flag, ChevronDown, ChevronUp };

            const insights: Array<{ label: string; desc: string; icon: keyof typeof iconMap }> = [];
            if (greatestRival && greatestRival.avgGap <= 3) insights.push({ label: "Closest Finishes", desc: `${greatestRival.driverId} races are decided by ${greatestRival.avgGap.toFixed(1)} positions on average`, icon: "Star" });
            if (greatestRival && Math.abs(greatestRival.won - greatestRival.lost) >= 5) {
              const dominant = greatestRival.won > greatestRival.lost ? "dominates" : "is dominated by";
              insights.push({ label: "One-Sided Rivalry", desc: `${driverFamily(id || "")} ${dominant} ${driverFamily(greatestRival.driverId)}`, icon: "Activity" });
            }
            if (greatestRival && greatestRival.races >= 15) insights.push({ label: "Longest Rivalry", desc: `${greatestRival.races} races against ${driverFamily(greatestRival.driverId)}`, icon: "Calendar" });
            if (greatestRival && greatestRival.battles >= 5) insights.push({ label: "Wheel-to-Wheel King", desc: `${greatestRival.battles} close battles with ${driverFamily(greatestRival.driverId)}`, icon: "Flag" });

            return (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

                {/* ===== SECTION 1: RIVAL CATEGORIES ===== */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
                  <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                    <Layers className="w-3.5 h-3.5 text-[#E10600]" />
                    Rival Categories
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                    {rivalCategories.map((cat, ci) => {
                      const Icon = iconMap[cat.icon];
                      return (
                        <motion.div
                          key={cat.label}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.05 * ci }}
                        >
                          <Link
                            to={`/drivers/${cat.data.driverId}`}
                            className="block rounded-[12px] border p-3 group card-hover"
                            style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = cat.accent; }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <Icon className="w-3 h-3" style={{ color: cat.accent }} />
                              <span className="text-[7px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>{cat.label}</span>
                            </div>
                            <p className="text-sm font-black text-white group-hover:text-[#E10600] transition-colors truncate" style={{ fontFamily: "var(--font-display)" }}>{driverFamily(cat.data.driverId)}</p>
                            <p className="text-[7px] text-[#A1A1AA] mt-1">{cat.sub}</p>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* ===== SECTION 3: HEAD-TO-HEAD COMPARISON ===== */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                  <div className="rounded-[12px] border overflow-hidden" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                    <div className="p-3 border-b border-white/5">
                      <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA] flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                        <Activity className="w-3.5 h-3.5 text-[#E10600]" />
                        Head-to-Head vs {driverFamily(greatestRival.driverId)}
                        <span className="text-white/20 text-[8px] font-normal ml-auto">{greatestRival.races} races</span>
                      </h3>
                    </div>
                    <div className="p-3 space-y-3">
                      {/* Win comparison bar */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[8px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>{driverFamily(id || "")}</span>
                          <span className="text-[8px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>{driverFamily(greatestRival.driverId)}</span>
                        </div>
                        <div className="flex items-center gap-0 h-5 rounded-full overflow-hidden">
                          <div className="h-full bg-[#E10600] flex items-center justify-end pr-1.5 text-[7px] font-bold text-white" style={{ width: `${h2hWinRate}%` }}>
                            {h2hWinRate > 15 ? greatestRival.won : ""}
                          </div>
                          <div className="h-full bg-[#FF8C00] flex items-center pl-1.5 text-[7px] font-bold text-white" style={{ width: `${100 - h2hWinRate}%` }}>
                            {h2hWinRate < 85 ? greatestRival.lost : ""}
                          </div>
                        </div>
                        <div className="flex justify-between mt-1">
                          <span className="text-[7px] text-[#A1A1AA]">{h2hWinRate}% win rate</span>
                          <span className="text-[7px] text-[#A1A1AA]">{100 - h2hWinRate}% loss rate</span>
                        </div>
                      </div>

                      {/* Stats grid */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                        <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                          <p className="text-[7px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Close Battles</p>
                          <p className="font-display font-black text-lg text-white mt-1">{greatestRival.battles}</p>
                          <p className="text-[7px] text-white/40">within 2 positions</p>
                        </div>
                        <div className="rounded-[12px] border p-3 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                          <p className="text-[7px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Avg Finish Gap</p>
                          <p className="font-display font-black text-lg text-white mt-1">{greatestRival.avgGap.toFixed(1)}</p>
                          <p className="text-[7px] text-white/40">positions apart</p>
                        </div>
                      </div>

                      {/* Races together */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {Array.from({ length: Math.min(greatestRival.races, 16) }).map((_, ri) => (
                          <div
                            key={ri}
                            className="w-2 h-5 rounded-[3px]"
                            style={{
                              backgroundColor: ri < Math.min(greatestRival.won, 16) ? "#E10600" : ri < Math.min(greatestRival.won + greatestRival.lost, 16) ? "#FF8C00" : "#222"
                            }}
                            title={`Race ${ri + 1}`}
                          />
                        ))}
                        {greatestRival.races > 16 && (
                          <span className="text-[7px] text-white/30 ml-1">+{greatestRival.races - 16}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* ===== SECTION 4: QUICK INSIGHTS ===== */}
                {insights.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
                    <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                      <Star className="w-3.5 h-3.5 text-[#E10600]" />
                      Rivalry Insights
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {insights.map((ins, ii) => {
                        const InsIcon = iconMap[ins.icon];
                        return (
                          <motion.div
                            key={ii}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: 0.05 * ii }}
                            whileHover={{ y: -2 }}
                            className="rounded-[12px] border p-3 flex items-start gap-3"
                            style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}
                          >
                            <div className="w-8 h-8 rounded-[8px] bg-[#E10600]/10 flex items-center justify-center shrink-0">
                              <InsIcon className="w-4 h-4 text-[#E10600]" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>{ins.label}</p>
                              <p className="text-[8px] text-[#A1A1AA] mt-0.5">{ins.desc}</p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* ===== SECTION 5: RIVALRY INTENSITY ===== */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
                  <div className="rounded-[12px] border p-4" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                    <div className="flex flex-col md:flex-row items-center gap-4">
                      <div className="relative w-16 h-16 md:w-20 md:h-20 shrink-0">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                          <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" />
                          <circle
                            cx="18" cy="18" r="15.5" fill="none"
                            stroke="url(#intensityGrad)" strokeWidth="2.5"
                            strokeDasharray={`${intensityScore} ${100 - intensityScore}`}
                            strokeLinecap="round"
                          />
                          <defs>
                            <linearGradient id="intensityGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#E10600" />
                              <stop offset="100%" stopColor="#FF8C00" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="font-display font-black text-lg md:text-xl text-white">{intensityScore}</span>
                        </div>
                      </div>
                      <div className="text-center md:text-left">
                        <p className="text-[7px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Rivalry Intensity</p>
                        <p className="font-display font-black text-xl md:text-2xl text-white mt-1">{intensityLabel}</p>
                        <p className="text-[8px] text-[#A1A1AA] mt-1">
                          Based on {greatestRival.battles} close battles, {greatestRival.races} races, {h2hWinRate}% win rate
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>

              </motion.div>
            );
          })()}
        </div>

        {/* Career Stats Section at bottom */}
        <div className="lg:col-span-12 space-y-6">

          {/* Career Stats */}
          <div className="rounded-[12px] border" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>Career Stats</span>
                <span className="text-[8px] text-[#A1A1AA] font-normal normal-case">(all seasons)</span>
              </h3>
            </div>

            <div className="p-3 space-y-4">
              {/* Championship */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Championship</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ["Titles", driver.championships, "#FFD700"],
                    ["Best Finish", bestFinishDisplay, bestFinishDisplay === "P1" ? "#FFD700" : "#A1A1AA"],
                    ["Win %", `${careerWinPct}%`, "#22C55E"],
                    ["Podium %", `${careerPodiumPct}%`, "#3B82F6"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-lg font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Race Results */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Race Results</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    ["Wins", careerWins, "#fbbf24"],
                    ["Podiums", careerPodiums, "#C4C4C4"],
                    ["Poles", careerPoles, "#E10600"],
                    ["Points", careerPoints, "#E10600"],
                    ["Fastest Laps", careerFastestLaps, "#A855F7"],
                    ["P2", careerP2, "#A1A1AA"],
                    ["P3", careerP3, "#CD7F32"],
                    ["DNS", careerDNSs, "#A1A1AA"],
                    ["DNFs", careerDNFs, "#EF4444"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-base font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Season Averages */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Averages</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ["Races", careerRaces, "#A1A1AA"],
                    ["Avg Finish", `P${careerAvgFinish}`, "#A1A1AA"],
                    ["Avg Pts/Season", careerAvgPointsPerSeason, "#E10600"],
                    ["Avg Grid Pos", avgGridPos.toFixed(1), "#3B82F6"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-lg font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Qualifying */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Qualifying</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    ["Front Row", frontRow, "#3B82F6"],
                    ["Top 3 Starts", top3Starts, "#3B82F6"],
                    ["Top 10 Starts", top10Starts, "#3B82F6"],
                    ["Pole Conv %", `${careerPoleConversion}%`, "#FFD700"],
                    ["Win from Pole %", `${careerWinFromPolePct}%`, "#FFD700"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-base font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Streaks */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Streaks</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["Longest Win Streak", longestWinStreak, "#fbbf24"],
                    ["Longest Podium Streak", longestPodiumStreak, "#C4C4C4"],
                    ["Longest Points Streak", longestPointsStreak, "#22C55E"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-lg font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recovery */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Recovery</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ["Wins from P10+", winsFromOutsideT10, "#22C55E"],
                    ["Podiums from P10+", podiumsFromOutsideT10, "#3B82F6"],
                    ["Total Pos Gained", totalPosGained, "#A855F7"],
                    ["Avg Gain/Recovery", `+${avgGain}`, "#22C55E"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-base font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Misc */}
              <div>
                <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>Other</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ["Races Led (est)", careerRacesLed, "#FFD700"],
                    ["Pos Gain/Race", `+${posGainedPerRace.toFixed(1)}`, "#22C55E"],
                    ["Points Finishes", pointsFinishesCount, "#3B82F6"],
                    ["Top 10 Finishes", top10FinishesCount, "#A1A1AA"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="rounded-[12px] border p-2.5 text-center" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}>
                      <p className="text-base font-black tabular-nums leading-none" style={{ color: color as string, fontFamily: "var(--font-display)" }}>{value}</p>
                      <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mt-1" style={{ fontFamily: "var(--font-display)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Special Milestones */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {biggestGain && (
                  <div className="rounded-[12px] border p-2.5 text-center card-hover" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#A855F7"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; }}
                  >
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>Biggest Grid Gain</p>
                    <Link to={`/races/${biggestGain.raceId}`} className="text-lg font-black text-white hover:text-[#A855F7] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                      +{biggestGain.gain}
                      <span className="block text-[9px] text-[#A1A1AA] font-normal">P{biggestGain.grid} &rarr; P{biggestGain.position}</span>
                    </Link>
                  </div>
                )}
                {firstWin && (
                  <div className="rounded-[12px] border p-2.5 text-center card-hover" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#fbbf24"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; }}
                  >
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>First Win</p>
                    <Link to={`/races/${firstWin.id}`} className="text-sm font-black text-white hover:text-[#fbbf24] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                      {firstWin.name}
                      <span className="block text-[9px] text-[#A1A1AA] font-normal">{firstWin.season}</span>
                    </Link>
                  </div>
                )}
                {lastWin && lastWin.id !== firstWin?.id && (
                  <div className="rounded-[12px] border p-2.5 text-center card-hover" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(0,0,0,0.3)" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#fbbf24"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; }}
                  >
                    <p className="text-[7px] uppercase tracking-widest text-[#A1A1AA] font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>Latest Win</p>
                    <Link to={`/races/${lastWin.id}`} className="text-sm font-black text-white hover:text-[#fbbf24] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                      {lastWin.name}
                      <span className="block text-[9px] text-[#A1A1AA] font-normal">{lastWin.season}</span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Biography and Metadata */}
          <div className="rounded-[12px] border p-5" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
            <h3 className="font-display font-semibold text-xs uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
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

            <div className="mt-6 pt-4 border-t border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>Date of Birth</p>
                <p className="text-xs font-black text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>{new Date(driver.dateOfBirth).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
              </div>
              <div className="rounded-[12px] border p-3" style={{ borderColor: "rgba(255,255,255,0.06)", backgroundColor: "rgba(255,255,255,0.03)" }}>
                <p className="text-[8px] uppercase tracking-widest text-[#A1A1AA] font-bold" style={{ fontFamily: "var(--font-display)" }}>Active Rank</p>
                <p className="text-xs font-black mt-1" style={{ fontFamily: "var(--font-display)", color: "#E10600" }}>P{activeRank || "-"} in {latestYear} Standings</p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}


