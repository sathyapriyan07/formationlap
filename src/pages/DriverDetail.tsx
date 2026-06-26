import { useEffect, useState, Fragment } from "react";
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
  const [teamTab, setTeamTab] = useState<"wins" | "podiums" | "poles" | "points" | "shared" | "onetwo" | "h2h">("wins");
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
      <div className="relative w-full min-h-[70vh] overflow-hidden bg-black flex items-end">
        <img
          src={driver.bannerUrl || driver.imageUrl}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.65] contrast-[1.05]"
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
                  {driver.nationalityImageUrl && <img src={driver.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block" />}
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
        
        {/* Right Column: Team-wise Performance & Results */}
        <div className="lg:col-span-12 space-y-6">

          {/* Current Season Stats */}
          <div className="overflow-x-auto border border-white/5 bg-[#111111]">
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>{selectedResultYear} Season Stats</span>
              </h3>
            </div>
            <table className="w-full text-xs">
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
                      <td className="py-1.5 px-2 text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold" style={{ fontFamily: "var(--font-display)" }}>{label as string}</td>
                      <td className={`py-1.5 px-2 text-right text-xs font-black tabular-nums ${isP1 ? "text-[#FFD700]" : "text-white"}`} style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Team Wise Performance */}
          <div className="p-5 md:p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Team-Wise Performance
            </h3>

            {/* Tab Dropdown */}
            <div className="mb-5">
              <SearchableSelect
                value={teamTab}
                onChange={(v) => setTeamTab(v as typeof teamTab)}
                options={[
                  { value: "wins", label: "Wins" },
                  { value: "podiums", label: "Podiums" },
                  { value: "poles", label: "Poles" },
                  { value: "points", label: "Points" },
                  { value: "shared", label: "Shared" },
                  { value: "onetwo", label: "1-2" },
                  { value: "h2h", label: "H2H" },
                ]}
              />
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
                const sharedTop2Details: Record<string, { raceId: string; myPos: number; partnerPos: number }[]> = {};
                for (const raceId of driverTop2RaceIds) {
                  const top2 = allResults.filter((r) => r.raceId === raceId && r.position >= 1 && r.position <= 2);
                  const myResult = top2.find((r) => r.driverId === id);
                  for (const pf of top2) {
                    if (pf.driverId === id) continue;
                    if (!sharedTop2Details[pf.driverId]) sharedTop2Details[pf.driverId] = [];
                    sharedTop2Details[pf.driverId].push({
                      raceId,
                      myPos: myResult?.position || 0,
                      partnerPos: pf.position,
                    });
                  }
                }
                return (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-2 px-2 text-left">#</th>
                        <th className="py-2 px-2 text-left">Driver</th>
                        <th className="py-2 px-2 text-right">1-2 Finishes</th>
                        <th className="py-2 px-2 text-right"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {sharedTop2Ranking.map(([driverId, count], idx) => {
                        const dr = allDrivers.find((d) => d.id === driverId);
                        const details = sharedTop2Details[driverId] || [];
                        const myP1 = details.filter((d) => d.myPos === 1).length;
                        const myP2 = details.filter((d) => d.myPos === 2).length;
                        const partnerP1 = details.filter((d) => d.partnerPos === 1).length;
                        const partnerP2 = details.filter((d) => d.partnerPos === 2).length;
                        const isExpanded = expandedOneTwoRow === driverId;
                        return (
                          <Fragment key={driverId}>
                            <tr
                              className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                              onClick={() => setExpandedOneTwoRow(isExpanded ? null : driverId)}
                            >
                              <td className="py-3 px-2">
                                <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                              </td>
                              <td className="py-3 px-2">
                                <Link to={`/drivers/${driverId}`} className="flex items-center gap-2 group" onClick={(e) => e.stopPropagation()}>
                                  <span className="text-[12px] font-black uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                    {dr ? dr.familyName : driverId}
                                  </span>
                                </Link>
                              </td>
                              <td className="py-3 px-2 text-right">
                                <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{count}</span>
                              </td>
                              <td className="py-3 px-2 text-right">
                                {isExpanded ? <ChevronUp className="w-4 h-4 text-[#E10600]" /> : <ChevronDown className="w-4 h-4 text-[#A1A1AA]" />}
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr>
                                <td colSpan={4} className="p-0">
                                  <div className="border-t border-white/5 bg-black/40 px-6 py-4">
                                    <div className="grid grid-cols-2 gap-6">
                                      <div>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA] block mb-2" style={{ fontFamily: "var(--font-display)" }}>{driver?.familyName || "Driver"}</span>
                                        <div className="flex items-center gap-4">
                                          <div>
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P1</span>
                                            <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{myP1}</p>
                                          </div>
                                          <div>
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P2</span>
                                            <p className="text-lg font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{myP2}</p>
                                          </div>
                                        </div>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA] block mb-2" style={{ fontFamily: "var(--font-display)" }}>{dr?.familyName || driverId}</span>
                                        <div className="flex items-center gap-4">
                                          <div>
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P1</span>
                                            <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{partnerP1}</p>
                                          </div>
                                          <div>
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P2</span>
                                            <p className="text-lg font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{partnerP2}</p>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                );
              }
              if (teamTab === "h2h") {
                if (teammateRanking.length === 0) return <p className="text-[#A1A1AA] text-xs text-center py-6">No teammate head-to-head data available.</p>;
                return (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-2 px-2 text-left">Team</th>
                          <th className="py-2 px-2 text-left">Teammate</th>
                          <th className="py-2 px-2 text-center">Quali</th>
                          <th className="py-2 px-2 text-center">Race</th>
                          <th className="py-2 px-2 text-right"></th>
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
                          const isExpanded = expandedH2HRow === driverId;
                          return (
                            <Fragment key={driverId}>
                              <tr
                                className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                                onClick={() => setExpandedH2HRow(isExpanded ? null : driverId)}
                              >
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
                                  <Link to={`/drivers/${driverId}`} className="flex items-center gap-2 group" onClick={(e) => e.stopPropagation()}>
                                    <span className="text-[12px] font-semibold text-white group-hover:text-[#E10600] transition-colors">
                                      {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                                    </span>
                                  </Link>
                                </td>
                                <td className="py-3 px-2 text-center">
                                  <span className="text-[12px] font-bold text-white tabular-nums">{h2h.qualifying.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.qualifying.lost}</span>
                                </td>
                                <td className="py-3 px-2 text-center">
                                  <span className="text-[12px] font-bold text-[#E10600] tabular-nums">{h2h.race.won}<span className="text-[#A1A1AA] font-normal">-</span>{h2h.race.lost}</span>
                                </td>
                                <td className="py-3 px-2 text-right">
                                  {isExpanded ? <ChevronUp className="w-4 h-4 text-[#E10600]" /> : <ChevronDown className="w-4 h-4 text-[#A1A1AA]" />}
                                </td>
                            </tr>
                            {isExpanded && (
                              <tr>
                                <td colSpan={5} className="p-0">
                                  <div className="border-t border-white/5 bg-black/40 px-6 py-4">
                                    <div className="grid grid-cols-3 gap-4">
                                      <div>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Qualifying %</span>
                                        <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{qualiPct}%</p>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Race %</span>
                                        <p className="text-sm font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{racePct}%</p>
                                      </div>
                                      <div>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Races Together</span>
                                        <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{qualiTotal}</p>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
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

            {circuitRecords.length > 0 ? (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                    <th className="py-2 px-2 text-left">Circuit</th>
                    <th className="py-2 px-2 text-right">Starts</th>
                    <th className="py-2 px-2 text-right">Wins</th>
                    <th className="py-2 px-2 text-right">Podiums</th>
                    <th className="py-2 px-2 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {circuitRecords.map((cr) => {
                    const isExpanded = expandedCircuitRow === cr.circuitId;
                    return (
                      <Fragment key={cr.circuitId}>
                        <tr
                          className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                          onClick={() => setExpandedCircuitRow(isExpanded ? null : cr.circuitId)}
                        >
                          <td className="py-3 px-2">
                            <Link to={`/circuits/${cr.circuitId}`} className="flex items-center gap-2 group" onClick={(e) => e.stopPropagation()}>
                              <span className="text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-[#E10600] transition-colors">{cr.circuit?.name || cr.circuitId}</span>
                            </Link>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{cr.starts}</span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{cr.wins}</span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{cr.podiums}</span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-[#E10600]" /> : <ChevronDown className="w-4 h-4 text-[#A1A1AA]" />}
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={5} className="p-0">
                              <div className="border-t border-white/5 bg-black/40 px-6 py-4">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Best Finish</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>P{cr.bestFinish}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Poles</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.poles}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Points</span>
                                    <p className="text-lg font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.points}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P2</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.p2}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>P3</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.p3}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>DNF</span>
                                    <p className="text-lg font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.dnf}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Pts Finishes</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.pointsFinishes}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Avg Pts</span>
                                    <p className="text-lg font-black text-[#E10600] mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.starts > 0 ? (cr.points / cr.starts).toFixed(1) : "0.0"}</p>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Worst Finish</span>
                                    <p className="text-lg font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{cr.worstFinish > 0 ? `P${cr.worstFinish}` : "—"}</p>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-6">No circuit records available for this driver.</p>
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
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3 flex items-center gap-2">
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
                            className="block relative overflow-hidden rounded-sm border border-white/5 bg-[#111111] p-3 group hover:border-white/10 transition-colors"
                          >
                            <div className="absolute bottom-0 right-0 w-16 h-16 opacity-100">
                              {driverPhoto(cat.data.driverId) && (
                                <img src={driverPhoto(cat.data.driverId)} alt="" className="w-full h-full object-contain" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 mb-2">
                              <Icon className="w-3 h-3" style={{ color: cat.accent }} />
                              <span className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">{cat.label}</span>
                            </div>
                            <p className="text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">{driverFamily(cat.data.driverId)}</p>
                            <p className="text-[8px] text-[#A1A1AA] mt-0.5">{cat.sub}</p>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* ===== SECTION 3: HEAD-TO-HEAD COMPARISON ===== */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
                  <div className="rounded-sm border border-white/5 bg-[#111111] overflow-hidden">
                    <div className="p-4 md:p-5 border-b border-white/5">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-[#E10600]" />
                        Head-to-Head vs {driverFamily(greatestRival.driverId)}
                        <span className="text-white/20 text-[8px] font-normal ml-auto">{greatestRival.races} races</span>
                      </h3>
                    </div>
                    <div className="p-4 md:p-5 space-y-4">
                      {/* Win comparison bar */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9px] font-bold text-white">{driverFamily(id || "")}</span>
                          <span className="text-[9px] font-bold text-white">{driverFamily(greatestRival.driverId)}</span>
                        </div>
                        <div className="flex items-center gap-0 h-5">
                          <div className="h-full bg-[#E10600] rounded-l-sm flex items-center justify-end pr-1.5 text-[8px] font-bold text-white" style={{ width: `${h2hWinRate}%` }}>
                            {h2hWinRate > 15 ? greatestRival.won : ""}
                          </div>
                          <div className="h-full bg-[#FF8C00] rounded-r-sm flex items-center pl-1.5 text-[8px] font-bold text-white" style={{ width: `${100 - h2hWinRate}%` }}>
                            {h2hWinRate < 85 ? greatestRival.lost : ""}
                          </div>
                        </div>
                        <div className="flex justify-between mt-1">
                          <span className="text-[8px] text-[#A1A1AA]">{h2hWinRate}% win rate</span>
                          <span className="text-[8px] text-[#A1A1AA]">{100 - h2hWinRate}% loss rate</span>
                        </div>
                      </div>

                      {/* Stats grid */}
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/5">
                        <div className="bg-black/40 rounded-sm p-3 text-center">
                          <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Close Battles</p>
                          <p className="font-display font-black text-lg md:text-xl text-white mt-1">{greatestRival.battles}</p>
                          <p className="text-[8px] text-white/40">within 2 positions</p>
                        </div>
                        <div className="bg-black/40 rounded-sm p-3 text-center">
                          <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Avg Finish Gap</p>
                          <p className="font-display font-black text-lg md:text-xl text-white mt-1">{greatestRival.avgGap.toFixed(1)}</p>
                          <p className="text-[8px] text-white/40">positions apart</p>
                        </div>
                      </div>

                      {/* Races together */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {Array.from({ length: Math.min(greatestRival.races, 16) }).map((_, ri) => (
                          <div
                            key={ri}
                            className="w-2 h-5 rounded-sm"
                            style={{
                              backgroundColor: ri < Math.min(greatestRival.won, 16) ? "#E10600" : ri < Math.min(greatestRival.won + greatestRival.lost, 16) ? "#FF8C00" : "#222"
                            }}
                            title={`Race ${ri + 1}`}
                          />
                        ))}
                        {greatestRival.races > 16 && (
                          <span className="text-[8px] text-white/30 ml-1">+{greatestRival.races - 16}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* ===== SECTION 4: QUICK INSIGHTS ===== */}
                {insights.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3 flex items-center gap-2">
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
                            className="rounded-sm border border-white/5 bg-[#111111] p-3 flex items-start gap-3"
                          >
                            <div className="w-8 h-8 rounded-sm bg-[#E10600]/10 flex items-center justify-center shrink-0">
                              <InsIcon className="w-4 h-4 text-[#E10600]" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold text-white">{ins.label}</p>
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
                  <div className="rounded-sm border border-white/5 bg-[#111111] p-4 md:p-5">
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
                        <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA]">Rivalry Intensity</p>
                        <p className="font-display font-black text-xl md:text-2xl text-white mt-1">{intensityLabel}</p>
                        <p className="text-[10px] text-[#A1A1AA] mt-1">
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
          <div className="overflow-x-auto border border-white/5 bg-[#111111]">
            <div className="p-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-xs uppercase text-white flex items-center gap-2">
                <span>Career Stats <span className="text-[9px] text-[#A1A1AA] font-normal normal-case">(all seasons)</span></span>
              </h3>
            </div>
            <table className="w-full text-xs">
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
                  ["Wins from P10+", winsFromOutsideT10],
                  ["Podiums from P10+", podiumsFromOutsideT10],
                  ["Total Pos Gained", totalPosGained],
                  ["Avg Gain/Recovery", `+${avgGain}`],
                  ["Longest Win Streak", longestWinStreak],
                  ["Longest Podium Streak", longestPodiumStreak],
                  ["Longest Points Streak", longestPointsStreak],
                  ["Front Row Starts", frontRow],
                  ["Top 3 Starts", top3Starts],
                  ["Top 10 Starts", top10Starts],
                  ["Avg Grid Pos", avgGridPos.toFixed(1)],
                  ["Pos Gain/Race", `+${posGainedPerRace.toFixed(1)}`],
                  ["Points Finishes", pointsFinishesCount],
                  ["Top 10 Finishes", top10FinishesCount],
                ].map(([label, value]) => {
                  const isP1 = (label as string) === "Wins" || (label as string) === "Titles" || (label as string === "Best Finish" && value === "P1");
                  return (
                    <tr key={label as string} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                      <td className="py-1.5 px-2 text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold" style={{ fontFamily: "var(--font-display)" }}>{label as string}</td>
                      <td className={`py-1.5 px-2 text-right text-xs font-black tabular-nums ${isP1 ? "text-[#FFD700]" : "text-white"}`} style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                    </tr>
                  );
                })}
                {biggestGain && (
                  <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                    <td className="py-1.5 px-2 text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold" style={{ fontFamily: "var(--font-display)" }}>Biggest Grid Gain</td>
                    <td className="py-1.5 px-2 text-right text-xs font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                      <Link to={`/races/${biggestGain.raceId}`} className="hover:text-[#E10600] transition-colors">+{biggestGain.gain} <span className="text-[9px] text-[#A1A1AA] font-normal">(P{biggestGain.grid} &rarr; P{biggestGain.position})</span></Link>
                    </td>
                  </tr>
                )}
                {firstWin && (
                  <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                    <td className="py-1.5 px-2 text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold" style={{ fontFamily: "var(--font-display)" }}>First Win</td>
                    <td className="py-1.5 px-2 text-right text-xs font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                      <Link to={`/races/${firstWin.id}`} className="hover:text-[#E10600] transition-colors">{firstWin.name} <span className="text-[9px] text-[#A1A1AA] font-normal">({firstWin.season})</span></Link>
                    </td>
                  </tr>
                )}
                {lastWin && lastWin.id !== firstWin?.id && (
                  <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                    <td className="py-1.5 px-2 text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold" style={{ fontFamily: "var(--font-display)" }}>Latest Win</td>
                    <td className="py-1.5 px-2 text-right text-xs font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                      <Link to={`/races/${lastWin.id}`} className="hover:text-[#E10600] transition-colors">{lastWin.name} <span className="text-[9px] text-[#A1A1AA] font-normal">({lastWin.season})</span></Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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

      </div>
    </div>
  );
}


