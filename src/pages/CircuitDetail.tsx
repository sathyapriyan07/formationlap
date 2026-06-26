import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { db } from "../lib/db";
import { Circuit, Race, RaceResult, Driver, Constructor } from "../types";
import { motion } from "motion/react";
import { Compass, Zap, MapPin, Award, Calendar, RefreshCw, AlertTriangle, ArrowLeft, Trophy, Layers, Flag, BarChart3, Users, Building2, Medal, Timer, Crown, TrendingUp, Clock, Star, ChevronRight } from "lucide-react";

const getFlagEmoji = (country: string): string => {
  const map: Record<string, string> = {
    "UK": "🇬🇧", "Great Britain": "🇬🇧", "Britain": "🇬🇧",
    "USA": "🇺🇸", "United States": "🇺🇸",
    "Spain": "🇪🇸", "France": "🇫🇷", "Italy": "🇮🇹", "Germany": "🇩🇪",
    "Monaco": "🇲🇨", "Belgium": "🇧🇪", "Netherlands": "🇳🇱",
    "Canada": "🇨🇦", "Brazil": "🇧🇷", "Japan": "🇯🇵", "Australia": "🇦🇺",
    "Mexico": "🇲🇽", "Singapore": "🇸🇬", "China": "🇨🇳",
    "Abu Dhabi": "🇦🇪", "UAE": "🇦🇪", "United Arab Emirates": "🇦🇪",
    "Qatar": "🇶🇦", "Saudi Arabia": "🇸🇦", "Bahrain": "🇧🇭",
    "Azerbaijan": "🇦🇿", "Austria": "🇦🇹", "Hungary": "🇭🇺",
    "Portugal": "🇵🇹", "Russia": "🇷🇺", "Turkey": "🇹🇷",
    "South Korea": "🇰🇷", "India": "🇮🇳", "Malaysia": "🇲🇾",
    "Argentina": "🇦🇷", "South Africa": "🇿🇦", "Switzerland": "🇨🇭",
    "Poland": "🇵🇱", "Sweden": "🇸🇪", "Finland": "🇫🇮",
    "New Zealand": "🇳🇿", "Ireland": "🇮🇪", "Czech Republic": "🇨🇿",
    "Denmark": "🇩🇰", "Thailand": "🇹🇭", "Indonesia": "🇮🇩",
    "Vietnam": "🇻🇳", "Morocco": "🇲🇦",
  };
  return map[country] || "";
};

const recordTableHeadClass =
  "border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]";
const recordTableRowClass = "border-b border-white/5 hover:bg-white/[0.03] transition-colors";

export default function CircuitDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordTab, setRecordTab] = useState<"wins" | "podiums" | "poles" | "analytics" | "specialists" | "teams" | "master" | "prestige">("wins");

  useEffect(() => {
    async function loadCircuitData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedCircuit, loadedRaces, loadedResults, loadedDrivers, loadedConstructors] = await Promise.all([
          db.getCircuit(id),
          db.getRaces(),
          db.getResults(),
          db.getDrivers(),
          db.getConstructors()
        ]);
        if (loadedCircuit) {
          setCircuit(loadedCircuit);
        }
        const circuitRaces = loadedRaces.filter((r) => r.circuitId === id);
        const circuitRaceIds = circuitRaces.map((r) => r.id);
        setRaces(circuitRaces);
        setResults(loadedResults.filter((r) => circuitRaceIds.includes(r.raceId)));
        setAllResults(loadedResults);
        setDrivers(loadedDrivers);
        setConstructors(loadedConstructors);
      } catch (err) {
        console.error("Error loading circuit details page:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCircuitData();
  }, [id]);

  const driverMap: Map<string, Driver> = new Map(drivers.map((d) => [d.id, d]));
  const constructorMap: Map<string, Constructor> = new Map(constructors.map((c) => [c.id, c]));

  // Wins per driver at this circuit
  const winCounts: Record<string, number> = {};
  for (const r of results) {
    if (r.position === 1) {
      winCounts[r.driverId] = (winCounts[r.driverId] || 0) + 1;
    }
  }
  const topWinners = Object.entries(winCounts)
    .sort(([, a], [, b]) => b - a);

  // Podiums per driver at this circuit
  const podiumCounts: Record<string, number> = {};
  for (const r of results) {
    if (r.position >= 1 && r.position <= 3) {
      podiumCounts[r.driverId] = (podiumCounts[r.driverId] || 0) + 1;
    }
  }
  const topPodiums = Object.entries(podiumCounts)
    .sort(([, a], [, b]) => b - a);

  // Poles per driver at this circuit (from starting grid position)
  const poleCounts: Record<string, number> = {};
  for (const r of results) {
    if (Number(r.grid) === 1) {
      poleCounts[r.driverId] = (poleCounts[r.driverId] || 0) + 1;
    }
  }
  const topPoles = Object.entries(poleCounts)
    .sort(([, a], [, b]) => b - a);

  // Team wins at this circuit
  const teamWinCounts: Record<string, number> = {};
  for (const r of results) {
    if (r.position === 1) {
      teamWinCounts[r.constructorId] = (teamWinCounts[r.constructorId] || 0) + 1;
    }
  }
  const topTeamWins = Object.entries(teamWinCounts).sort(([, a], [, b]) => b - a);

  const firstRaceYear = races.length > 0 ? Math.min(...races.map((r) => r.season)) : null;
  const lastRaceYear = races.length > 0 ? Math.max(...races.map((r) => r.season)) : null;

  const repeatWinners = Object.entries(winCounts)
    .filter(([, count]) => count >= 2)
    .sort(([, a], [, b]) => b - a);

  const winnersTimeline = races
    .filter((r) => r.status === "completed")
    .map((r) => {
      const winner = results.find((res) => res.raceId === r.id && res.position === 1);
      return { race: r, winner };
    })
    .filter((x) => x.winner)
    .sort((a, b) => a.race.season - b.race.season || a.race.round - b.race.round);

  // Fastest lap record at this circuit (from race results with fastestLapRank === 1)
  const raceIdMap: Map<string, Race> = new Map(races.map((r) => [r.id, r]));
  function parseLapTime(time: string): number {
    const parts = time.split(":");
    if (parts.length === 2) return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
    return parseFloat(parts[0]);
  }
  let fastestLap: { time: string; driverId: string; year: number } | null = null;
  for (const r of results) {
    if (r.fastestLapRank === 1 && r.fastestLapTime) {
      const timeNum = parseLapTime(r.fastestLapTime);
      if (!fastestLap || timeNum < parseLapTime(fastestLap.time)) {
        fastestLap = { time: r.fastestLapTime, driverId: r.driverId, year: raceIdMap.get(r.raceId)?.season || 0 };
      }
    }
  }

  // --- Circuit Analytics ---
  const completedRaces = races.filter((r) => r.status === "completed");

  const avgWinningGrid = (() => {
    const grids = completedRaces.map((r) => {
      const winner = results.find((res) => res.raceId === r.id && res.position === 1);
      return winner?.grid ?? null;
    }).filter((g): g is number => g !== null && g > 0);
    if (grids.length === 0) return null;
    return grids.reduce((a, b) => a + b, 0) / grids.length;
  })();

  const poleToWinConversion = (() => {
    const racesWithGrid = completedRaces.filter((r) => results.some((res) => res.raceId === r.id && res.grid === 1));
    const poleWon = racesWithGrid.filter((r) => {
      const winner = results.find((res) => res.raceId === r.id && res.position === 1);
      const poleSitter = results.find((res) => res.raceId === r.id && res.grid === 1);
      return winner && poleSitter && winner.driverId === poleSitter.driverId;
    });
    if (racesWithGrid.length === 0) return null;
    return (poleWon.length / racesWithGrid.length) * 100;
  })();

  const avgDNFs = (() => {
    const dnfCounts = completedRaces.map((r) =>
      results.filter((res) => res.raceId === r.id && res.position === 999).length
    );
    if (dnfCounts.length === 0) return null;
    return dnfCounts.reduce((a, b) => a + b, 0) / dnfCounts.length;
  })();

  const avgWinnerMargin = (() => {
    const margins = completedRaces.map((r) => {
      const p1 = results.find((res) => res.raceId === r.id && res.position === 1);
      const p2 = results.find((res) => res.raceId === r.id && res.position === 2);
      if (!p1?.time || !p2?.time) return null;
      if (p2.time.startsWith("+")) {
        const gap = parseFloat(p2.time.replace(/[^0-9.]/g, ""));
        return Number.isFinite(gap) ? gap : null;
      }
      const timeToSec = (t: string) => {
        const parts = t.split(":");
        if (parts.length === 3) return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
        if (parts.length === 2) return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
        return parseFloat(t);
      };
      const diff = timeToSec(p2.time) - timeToSec(p1.time);
      return Number.isFinite(diff) && diff > 0 ? diff : null;
    }).filter((m): m is number => m !== null);
    if (margins.length === 0) return null;
    return margins.reduce((a, b) => a + b, 0) / margins.length;
  })();

  const mostCommonTeam = topTeamWins.length > 0 ? topTeamWins[0] : null;
  const mostCommonDriver = topWinners.length > 0 ? topWinners[0] : null;

  // --- Driver Specialists ---
  const bestQualifiers = (() => {
    const gridData: Record<string, { sum: number; count: number }> = {};
    for (const r of completedRaces) {
      for (const res of results.filter((res) => res.raceId === r.id && Number(res.grid) > 0)) {
        if (!gridData[res.driverId]) gridData[res.driverId] = { sum: 0, count: 0 };
        gridData[res.driverId].sum += Number(res.grid);
        gridData[res.driverId].count++;
      }
    }
    return Object.entries(gridData)
      .filter(([, v]) => v.count >= 3)
      .map(([driverId, v]) => ({ driverId, avgGrid: v.sum / v.count }))
      .sort((a, b) => a.avgGrid - b.avgGrid);
  })();

  const podiumConversion = (() => {
    const data: Record<string, { wins: number; podiums: number }> = {};
    for (const r of completedRaces) {
      for (const res of results.filter((res) => res.raceId === r.id && res.position >= 1 && res.position <= 3)) {
        if (!data[res.driverId]) data[res.driverId] = { wins: 0, podiums: 0 };
        data[res.driverId].podiums++;
        if (res.position === 1) data[res.driverId].wins++;
      }
    }
    return Object.entries(data)
      .filter(([, v]) => v.wins >= 1)
      .map(([d, v]) => ({ driverId: d, conversion: v.podiums / v.wins }))
      .sort((a, b) => b.conversion - a.conversion);
  })();

  const mostConsecutiveWins = (() => {
    if (winnersTimeline.length === 0) return null;
    let maxStreak = 1;
    let currentStreak = 1;
    let bestDriver = winnersTimeline[0].winner!.driverId;
    let currentDriver = winnersTimeline[0].winner!.driverId;
    for (let i = 1; i < winnersTimeline.length; i++) {
      if (winnersTimeline[i].winner!.driverId === currentDriver) {
        currentStreak++;
      } else {
        currentDriver = winnersTimeline[i].winner!.driverId;
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
        bestDriver = currentDriver;
      }
    }
    return { driverId: bestDriver, streak: maxStreak };
  })();

  const polesTimeline = completedRaces
    .map((r) => {
      const poleSitter = results.find((res) => res.raceId === r.id && Number(res.grid) === 1);
      return { race: r, poleSitter };
    })
    .filter((x) => x.poleSitter)
    .sort((a, b) => a.race.season - b.race.season || a.race.round - b.race.round);

  const mostConsecutivePoles = (() => {
    if (polesTimeline.length === 0) return null;
    let maxStreak = 1;
    let currentStreak = 1;
    let bestDriver = polesTimeline[0].poleSitter!.driverId;
    let currentDriver = polesTimeline[0].poleSitter!.driverId;
    for (let i = 1; i < polesTimeline.length; i++) {
      if (polesTimeline[i].poleSitter!.driverId === currentDriver) {
        currentStreak++;
      } else {
        currentDriver = polesTimeline[i].poleSitter!.driverId;
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
        bestDriver = currentDriver;
      }
    }
    return { driverId: bestDriver, streak: maxStreak };
  })();

  const podiumDriversPerRace: { raceId: string; drivers: string[] }[] = completedRaces
    .sort((a, b) => a.season - b.season || a.round - b.round)
    .map((r) => {
      const finishers = results
        .filter((res) => res.raceId === r.id && res.position >= 1 && res.position <= 3)
        .map((res) => res.driverId);
      return { raceId: r.id, drivers: finishers };
    });

  const mostConsecutivePodiums = (() => {
    const allDrivers = [...new Set(podiumDriversPerRace.flatMap((p) => p.drivers))];
    let maxStreak = 0;
    let bestDriver: string | null = null;
    for (const driverId of allDrivers) {
      let current = 0;
      let best = 0;
      for (const p of podiumDriversPerRace) {
        if (p.drivers.includes(driverId)) {
          current++;
          if (current > best) best = current;
        } else {
          current = 0;
        }
      }
      if (best > maxStreak) {
        maxStreak = best;
        bestDriver = driverId;
      }
    }
    if (!bestDriver || maxStreak < 2) return null;
    return { driverId: bestDriver, streak: maxStreak };
  })();

  // --- Team Specialists ---
  const teamDominance = topTeamWins
    .map(([constructorId, wins]) => {
      const totalRaces = completedRaces.length;
      const teamRaces = results.filter(
        (r) => r.constructorId === constructorId && completedRaces.some((cr) => cr.id === r.raceId)
      );
      const uniqueRaces = new Set(teamRaces.map((r) => r.raceId)).size;
      return {
        constructorId,
        wins,
        races: uniqueRaces,
        winPct: totalRaces > 0 ? (wins / totalRaces) * 100 : 0,
      };
    })
    .sort((a, b) => b.wins - a.wins);

  const mostConsecutiveTeamWins = (() => {
    const teamTimeline = winnersTimeline.map((x) => x.winner!.constructorId);
    if (teamTimeline.length === 0) return null;
    let maxStreak = 1;
    let currentStreak = 1;
    let bestTeam = teamTimeline[0];
    for (let i = 1; i < teamTimeline.length; i++) {
      if (teamTimeline[i] === teamTimeline[i - 1]) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
        bestTeam = teamTimeline[i];
      }
    }
    return { constructorId: bestTeam, streak: maxStreak };
  })();

  const mostConsecutiveTeamPoles = (() => {
    const teamPoleTimeline = polesTimeline.map((x) => x.poleSitter!.constructorId);
    if (teamPoleTimeline.length === 0) return null;
    let maxStreak = 1;
    let currentStreak = 1;
    let bestTeam = teamPoleTimeline[0];
    for (let i = 1; i < teamPoleTimeline.length; i++) {
      if (teamPoleTimeline[i] === teamPoleTimeline[i - 1]) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
        bestTeam = teamPoleTimeline[i];
      }
    }
    return { constructorId: bestTeam, streak: maxStreak };
  })();

  const teamEraBreakdown = (() => {
    const eras: Record<string, Record<string, number>> = {};
    for (const { race, winner } of winnersTimeline) {
      const decade = `${Math.floor(race.season / 10) * 10}s`;
      if (!eras[decade]) eras[decade] = {};
      const teamId = winner!.constructorId;
      eras[decade][teamId] = (eras[decade][teamId] || 0) + 1;
    }
    return Object.entries(eras)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([decade, teams]) => ({
        decade,
        teams: Object.entries(teams)
          .sort(([, a], [, b]) => b - a)
          .map(([constructorId, wins]) => ({ constructorId, wins })),
      }));
  })();

  // --- Circuit Master Rankings ---
  const masterRankings = (() => {
    const stats: Record<string, { wins: number; podiums: number; poles: number; points: number; races: number; fl: number }> = {};
    for (const r of completedRaces) {
      for (const res of results.filter((res) => res.raceId === r.id)) {
        if (!stats[res.driverId]) stats[res.driverId] = { wins: 0, podiums: 0, poles: 0, points: 0, races: 0, fl: 0 };
        stats[res.driverId].races++;
        stats[res.driverId].points += res.points || 0;
        if (res.position === 1) stats[res.driverId].wins++;
        if (res.position >= 1 && res.position <= 3) stats[res.driverId].podiums++;
        if (Number(res.grid) === 1) stats[res.driverId].poles++;
        if (res.fastestLapRank === 1) stats[res.driverId].fl++;
      }
    }
    return Object.entries(stats)
      .map(([driverId, s]) => ({
        driverId,
        score: s.wins * 15 + (s.podiums - s.wins) * 5 + s.poles * 3 + s.points * 0.05 + s.races * 2 + s.fl * 2,
        ...s,
      }))
      .sort((a, b) => b.score - a.score);
  })();

  // --- Circuit Prestige Score ---
  const yearsOnCalendar = (() => {
    const seasons = new Set(races.map((r) => r.season));
    return seasons.size;
  })();

  const championsHere = (() => {
    const seasonChampions: Record<number, string> = {};
    const seasonRaces = new Map<number, Race[]>();
    for (const r of allResults) {
      const race = races.find((rc) => rc.id === r.raceId);
      if (!race) continue;
      if (!seasonRaces.has(race.season)) seasonRaces.set(race.season, []);
    }
    for (const [season] of seasonRaces) {
      const seasonResults = allResults.filter((r) => {
        const race = races.find((rc) => rc.id === r.raceId);
        return race && race.season === season;
      });
      const driverPoints: Record<string, number> = {};
      for (const r of seasonResults) {
        driverPoints[r.driverId] = (driverPoints[r.driverId] || 0) + (r.points || 0);
      }
      const top = Object.entries(driverPoints).sort(([, a], [, b]) => b - a);
      if (top.length > 0) seasonChampions[season] = top[0][0];
    }
    let count = 0;
    for (const r of completedRaces) {
      const winner = results.find((res) => res.raceId === r.id && res.position === 1);
      if (winner && seasonChampions[r.season] === winner.driverId) {
        count++;
      }
    }
    return count;
  })();

  const seasonSet = new Set<number>();
  for (const r of races) seasonSet.add(r.season);
  const circuitSeasons: number[] = [...seasonSet].sort((a, b) => a - b);
  const prestigeScore = yearsOnCalendar * 5 + championsHere * 25;

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E10600] " />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest">Loading GPS geometry...</p>
      </div>
    );
  }

  if (!circuit) {
    return (
      <div className="min-h-screen bg-black text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 border border-white/5 bg-[#111111]">
          <AlertTriangle className="w-12 h-12 text-[#E10600] mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Circuit Not Found</h1>
          <p className="text-[#A1A1AA] text-sm mb-6">The requested track parameters can't be matched with stored database records.</p>
          <Link to="/circuits" className="bg-[#E10600] text-white text-xs font-bold px-6 py-3 rounded-sm uppercase">
            Return to Circuit List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div id="circuit-detail-view" className="bg-black min-h-screen text-white pt-20 pb-20">
      
      {/* ===== F1 TV PREMIUM CIRCUIT HERO ===== */}
      <div className="relative w-full min-h-[46vh] md:min-h-[52vh] lg:min-h-[60vh] overflow-hidden bg-black flex items-end">
        {/* Layer 1: Circuit photography */}
        <img
          src={circuit.imageUrl}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.2] contrast-[1.05] scale-105"
        />
        {/* Premium background effects */}
        <div className="absolute inset-0 opacity-[0.025] pointer-events-none mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
        <div className="absolute inset-0 bg-gradient-to-br from-[#E10600]/08 via-transparent to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black to-transparent z-10" />
        {/* Diagonal racing stripe */}
        <div className="absolute top-0 right-0 w-64 h-64 opacity-[0.03] pointer-events-none overflow-hidden">
          <div className="absolute top-0 right-0 w-0 h-0 border-t-[200px] border-r-[200px] border-t-transparent border-r-[#E10600]" />
        </div>
        {/* Vignette */}
        <div className="absolute inset-0 bg-radial-[at_50%_50%] from-transparent via-transparent to-black/60 pointer-events-none z-[2]" />

        {/* Layer 2: Oversized circuit name watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-[3]">
          <motion.span
            initial={{ opacity: 0, scale: 1.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="text-[clamp(4rem,15vw,12rem)] font-black text-white/[0.04] uppercase leading-none tracking-tight whitespace-nowrap text-center px-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {circuit.name}
          </motion.span>
        </div>

        {/* Layer 3: Foreground content */}
        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 md:pb-10">

          {/* Top bar */}
          <div className="flex items-start justify-between mb-4 md:mb-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
              <Link to="/circuits" className="inline-flex items-center gap-1.5 text-[9px] md:text-[10px] font-bold text-[#A1A1AA] hover:text-white uppercase tracking-[0.2em] transition-colors group">
                <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                <span>Back to Circuits</span>
              </Link>
            </motion.div>
          </div>

          {/* Main content: Title + Map */}
          <div className="flex flex-col lg:flex-row lg:items-end gap-6 lg:gap-12">
            {/* Left: Title */}
            <div className="flex-1 min-w-0">
              {/* Country */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="flex items-center gap-2 mb-2"
              >
                <span className="text-lg md:text-xl">{getFlagEmoji(circuit.country)}</span>
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-[#E10600]">{circuit.country}</span>
              </motion.div>

              {/* Circuit Name */}
              <motion.h1
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="font-display font-black uppercase leading-[0.9] text-white"
              >
                <span className="text-[clamp(1.8rem,6vw,5rem)] block tracking-tight">
                  {circuit.name}
                </span>
              </motion.h1>

              {/* Locality */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="text-xs md:text-sm text-[#A1A1AA] flex items-center gap-1.5 mt-2"
              >
                <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#E10600] shrink-0" />
                <span>{circuit.locality}</span>
              </motion.p>

              {/* Circuit Tags */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.35 }}
                className="flex flex-wrap gap-1.5 mt-3"
              >
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[8px] font-bold uppercase tracking-wider bg-white/[0.04] border border-white/5 text-white/50">
                  <MapPin className="w-2.5 h-2.5" /> {circuit.country}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[8px] font-bold uppercase tracking-wider bg-white/[0.04] border border-white/5 text-white/50">
                  <Layers className="w-2.5 h-2.5" /> Permanent Circuit
                </span>
                {circuit.turns > 12 && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[8px] font-bold uppercase tracking-wider bg-white/[0.04] border border-white/5 text-white/50">
                    <Zap className="w-2.5 h-2.5" /> Technical
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-1 text-[8px] font-bold uppercase tracking-wider bg-white/[0.04] border border-white/5 text-white/50">
                  <Calendar className="w-2.5 h-2.5" /> Since {firstRaceYear || "—"}
                </span>
              </motion.div>
            </div>

            {/* Right: Circuit Map / Outline */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.35, ease: "easeOut" }}
              className="shrink-0 w-full lg:w-72 xl:w-80"
            >
              <div className="relative aspect-[16/9] lg:aspect-[4/3] overflow-hidden border border-white/5 bg-black/60">
                {circuit.mapSvg ? (
                  <>
                    <div className="absolute inset-0 flex items-center justify-center p-4" dangerouslySetInnerHTML={{ __html: circuit.mapSvg }} />
                    {/* Glow overlay */}
                    <motion.div
                      className="absolute inset-0 pointer-events-none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.2, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <div className="absolute inset-4 border border-[#E10600]/20 rounded-full" />
                    </motion.div>
                  </>
                ) : (
                  <>
                    {/* Abstract track SVG */}
                    <svg viewBox="0 0 200 150" className="w-full h-full opacity-[0.15]">
                      <ellipse cx="100" cy="75" rx="80" ry="50" fill="none" stroke="#E10600" strokeWidth="1.5" strokeDasharray="4 3" />
                      <ellipse cx="100" cy="75" rx="55" ry="30" fill="none" stroke="#E10600" strokeWidth="0.8" strokeDasharray="3 4" />
                      <ellipse cx="100" cy="75" rx="30" ry="12" fill="none" stroke="#E10600" strokeWidth="0.5" strokeDasharray="2 5" />
                      <circle cx="100" cy="75" r="2" fill="#E10600" />
                    </svg>
                    <motion.div
                      className="absolute inset-0"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.15, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <svg viewBox="0 0 200 150" className="w-full h-full">
                        <ellipse cx="100" cy="75" rx="80" ry="50" fill="none" stroke="#E10600" strokeWidth="3" strokeDasharray="200" strokeDashoffset="200">
                          <animate attributeName="stroke-dashoffset" from="200" to="0" dur="3s" fill="freeze" />
                        </ellipse>
                      </svg>
                    </motion.div>
                  </>
                )}
                {/* Circuit name overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[7px] font-black uppercase tracking-[0.3em] text-white/[0.08] text-center px-4" style={{ fontFamily: "var(--font-display)" }}>
                    {circuit.name}
                  </span>
                </div>
                {/* Corner label */}
                <div className="absolute top-2 left-2">
                  <span className="text-[6px] font-bold uppercase tracking-widest text-white/20">Layout</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Stats Cards — 2x2 grid */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mt-4 md:mt-6"
          >
            {/* Track Length */}
            <div className="backdrop-blur-sm bg-white/[0.03] border border-white/5 p-3 md:p-4 hover:bg-white/[0.06] transition-colors group">
              <div className="flex items-center gap-2 mb-2">
                <Compass className="w-3 h-3 text-[#E10600]" />
                <span className="text-[8px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">Track Length</span>
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.7 }}
                className="text-lg md:text-2xl font-black text-white font-mono"
              >
                {circuit.lengthKm} <span className="text-[10px] md:text-xs font-medium text-white/40 font-sans">km</span>
              </motion.p>
            </div>

            {/* Turns */}
            <div className="backdrop-blur-sm bg-white/[0.03] border border-white/5 p-3 md:p-4 hover:bg-white/[0.06] transition-colors group">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-3 h-3 text-[#E10600]" />
                <span className="text-[8px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">Turns</span>
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.75 }}
                className="text-lg md:text-2xl font-black text-white font-mono"
              >
                {circuit.turns}
              </motion.p>
            </div>

            {/* First GP */}
            <div className="backdrop-blur-sm bg-white/[0.03] border border-white/5 p-3 md:p-4 hover:bg-white/[0.06] transition-colors group">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-3 h-3 text-[#E10600]" />
                <span className="text-[8px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">First GP</span>
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.8 }}
                className="text-lg md:text-2xl font-black text-white font-mono"
              >
                {firstRaceYear || "—"}
              </motion.p>
            </div>

            {/* Latest GP */}
            <div className="backdrop-blur-sm bg-white/[0.03] border border-white/5 p-3 md:p-4 hover:bg-white/[0.06] transition-colors group">
              <div className="flex items-center gap-2 mb-2">
                <Flag className="w-3 h-3 text-[#E10600]" />
                <span className="text-[8px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">Latest GP</span>
              </div>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.85 }}
                className="text-lg md:text-2xl font-black text-white font-mono"
              >
                {lastRaceYear || "—"}
              </motion.p>
            </div>
          </motion.div>

          {/* Fastest Lap Premium Card */}
          {(() => {
            if (!fastestLap) return null;
            const fd = driverMap.get(fastestLap.driverId);
            const fres = results.find((r) => r.driverId === fastestLap.driverId && r.fastestLapRank === 1);
            const ftm = fres ? constructorMap.get(fres.constructorId) : null;
            return (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.95 }}
                className="relative overflow-hidden border border-white/5 mt-3 md:mt-4"
                style={{ background: ftm?.colorCode ? `linear-gradient(135deg, ${ftm.colorCode}25 0%, #111 100%)` : "linear-gradient(135deg, #E10600/15 0%, #111 100%)" }}
              >
                {ftm?.logoUrl && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-[0.06] pointer-events-none">
                    <img src={ftm.logoUrl} alt="" className="w-16 h-16 object-contain" />
                  </div>
                )}
                <div className="relative z-10 flex items-center gap-4 p-3 md:p-4">
                  <div className="shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#E10600]/20 border border-[#E10600]/30 flex items-center justify-center">
                    <Timer className="w-4 h-4 md:w-5 md:h-5 text-[#E10600]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[7px] md:text-[8px] font-bold uppercase tracking-[0.2em] text-[#E10600]">Fastest Lap</span>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-0.5">
                      <span className="text-lg md:text-xl font-black text-white font-mono">{fastestLap.time}</span>
                      {fd && (
                        <span className="text-xs md:text-sm font-black text-white/80" style={{ fontFamily: "var(--font-display)" }}>
                          {fd.givenName} {fd.familyName}
                        </span>
                      )}
                      {ftm && <span className="text-[9px] md:text-[10px] text-white/40">{ftm.name}</span>}
                      <span className="text-[9px] md:text-[10px] text-white/30 font-mono">({fastestLap.year})</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Specs / SVGs */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Most Successful Driver */}
          <div className="border border-white/5 bg-[#111111]">
            <div className="px-3 py-2 border-b border-white/5">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Most Successful Driver</h3>
            </div>
            {topWinners.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                    <th className="py-1.5 px-2 text-left">#</th>
                    <th className="py-1.5 px-2 text-left">Driver</th>
                    <th className="py-1.5 px-2 text-right">Wins</th>
                  </tr>
                </thead>
                <tbody>
                  {topWinners.slice(0, 1).map(([driverId, wins], idx) => {
                    const dr = driverMap.get(driverId);
                    return (
                      <tr key={driverId} onClick={() => navigate(`/drivers/${driverId}`)} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer">
                        <td className="py-1.5 px-2">
                          <span className="text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-2">
                            {dr?.nationalityImageUrl && <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />}
                            <span className="text-[11px] font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName || driverId}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-xs font-black tabular-nums text-[#fbbf24]" style={{ fontFamily: "var(--font-display)" }}>{wins}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-[#A1A1AA] py-4 px-3">No winners recorded.</p>
            )}
          </div>

          {/* Most Successful Team */}
          <div className="border border-white/5 bg-[#111111]">
            <div className="px-3 py-2 border-b border-white/5">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Most Successful Team</h3>
            </div>
            {topTeamWins.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                    <th className="py-1.5 px-2 text-left">#</th>
                    <th className="py-1.5 px-2 text-left">Team</th>
                    <th className="py-1.5 px-2 text-right">Wins</th>
                  </tr>
                </thead>
                <tbody>
                  {topTeamWins.slice(0, 1).map(([constructorId, wins], idx) => {
                    const cons = constructorMap.get(constructorId);
                    const tc = cons?.colorCode || "#E10600";
                    return (
                      <tr key={constructorId} onClick={() => navigate(`/teams/${constructorId}`)} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer">
                        <td className="py-1.5 px-2">
                          <span className="text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-2">
                            {cons?.logoUrl ? <img src={cons.logoUrl} alt={cons.name} className="w-4 h-4 object-contain shrink-0" /> : <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tc }} />}
                            <span className="text-[11px] font-black uppercase tracking-widest hover:text-[#E10600] transition-colors" style={{ color: tc, fontFamily: "var(--font-display)" }}>
                              {cons?.name || constructorId}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-xs font-black tabular-nums" style={{ color: tc, fontFamily: "var(--font-display)" }}>{wins}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-[#A1A1AA] py-4 px-3">No winners recorded.</p>
            )}
          </div>

          {/* Repeat Winners */}
          <div className="border border-white/5 bg-[#111111]">
            <div className="px-3 py-2 border-b border-white/5">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Repeat Winners</h3>
            </div>
            {repeatWinners.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                    <th className="py-1.5 px-2 text-left">#</th>
                    <th className="py-1.5 px-2 text-left">Driver</th>
                    <th className="py-1.5 px-2 text-right">Wins</th>
                  </tr>
                </thead>
                <tbody>
                  {repeatWinners.map(([driverId, count], idx) => {
                    const dr = driverMap.get(driverId);
                    return (
                      <tr key={driverId} onClick={() => navigate(`/drivers/${driverId}`)} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer">
                        <td className="py-1.5 px-2">
                          <span className="text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-2">
                            {dr?.nationalityImageUrl && <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />}
                            <span className="text-[11px] font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName || driverId}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-xs font-black tabular-nums text-[#fbbf24]" style={{ fontFamily: "var(--font-display)" }}>{count}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-[#A1A1AA] py-4 px-3">No repeat winners.</p>
            )}
          </div>

        </div>

        {/* Right Column: Narrative Biography & Host races */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* History Narrative and Biography */}
          <div className="p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit History & Heritage
            </h3>
            <p className="text-sm font-light text-gray-300 leading-relaxed tracking-wider">
              {circuit.biography}
            </p>
          </div>

          {/* Circuit Records */}
          <div className="p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Records
            </h3>

            {/* Tab switcher - flat underline */}
            <div className="grid grid-cols-3 sm:grid-cols-8 border-b border-white/10 mb-5">
              <button
                onClick={() => setRecordTab("wins")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "wins" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Most Wins</span>
              </button>
              <button
                onClick={() => setRecordTab("podiums")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "podiums" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Most Podiums</span>
              </button>
              <button
                onClick={() => setRecordTab("poles")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "poles" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Most Poles</span>
              </button>
              <button
                onClick={() => setRecordTab("analytics")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "analytics" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analytics</span>
              </button>
              <button
                onClick={() => setRecordTab("specialists")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "specialists" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Driver Specialists</span>
              </button>
              <button
                onClick={() => setRecordTab("teams")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "teams" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Team Specialists</span>
              </button>
              <button
                onClick={() => setRecordTab("master")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "master" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Medal className="w-3.5 h-3.5" />
                <span>Master Rank</span>
              </button>
              <button
                onClick={() => setRecordTab("prestige")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "prestige" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Prestige</span>
              </button>
            </div>

            {/* Wins */}
            {recordTab === "wins" && (
              <div className="overflow-x-auto">
                {topWinners.length > 0 ? (
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">#</th>
                        <th className="py-1.5 px-2 text-center"></th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">Wins</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topWinners.slice(0, 10).map(([driverId, count], idx) => {
                        const dr = driverMap.get(driverId);
                        return (
                          <tr key={driverId} className={recordTableRowClass}>
                            <td className="py-1.5 px-2">
                              <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <span className="text-[10px] text-[#A1A1AA]">—</span>
                            </td>
                            <td className="py-1.5 px-2">
                              <Link to={`/drivers/${driverId}`} className="flex items-center gap-1.5 group">
                                {dr?.nationalityImageUrl && (
                                  <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                )}
                                <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {dr ? dr.familyName : driverId}
                                </span>
                              </Link>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] font-bold text-[#E10600]">{count}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-[#A1A1AA] text-xs text-center py-6">No win records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {recordTab === "podiums" && (
              <div className="overflow-x-auto">
                {topPodiums.length > 0 ? (
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">#</th>
                        <th className="py-1.5 px-2 text-center"></th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">Podiums</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topPodiums.slice(0, 10).map(([driverId, count], idx) => {
                        const dr = driverMap.get(driverId);
                        return (
                          <tr key={driverId} className={recordTableRowClass}>
                            <td className="py-1.5 px-2">
                              <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <span className="text-[10px] text-[#A1A1AA]">—</span>
                            </td>
                            <td className="py-1.5 px-2">
                              <Link to={`/drivers/${driverId}`} className="flex items-center gap-1.5 group">
                                {dr?.nationalityImageUrl && (
                                  <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                )}
                                <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {dr ? dr.familyName : driverId}
                                </span>
                              </Link>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] font-bold text-[#E10600]">{count}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-[#A1A1AA] text-xs text-center py-6">No podium records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {recordTab === "poles" && (
              <div className="overflow-x-auto">
                {topPoles.length > 0 ? (
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">#</th>
                        <th className="py-1.5 px-2 text-center"></th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">Poles</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topPoles.slice(0, 10).map(([driverId, count], idx) => {
                        const dr = driverMap.get(driverId);
                        return (
                          <tr key={driverId} className={recordTableRowClass}>
                            <td className="py-1.5 px-2">
                              <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <span className="text-[10px] text-[#A1A1AA]">—</span>
                            </td>
                            <td className="py-1.5 px-2">
                              <Link to={`/drivers/${driverId}`} className="flex items-center gap-1.5 group">
                                {dr?.nationalityImageUrl && (
                                  <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                )}
                                <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {dr ? dr.familyName : driverId}
                                </span>
                              </Link>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] font-bold text-[#E10600]">{count}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-[#A1A1AA] text-xs text-center py-6">No pole records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Analytics */}
            {recordTab === "analytics" && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[400px]">
                  <thead>
                    <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                      <th className="py-1.5 px-2 text-left">Metric</th>
                      <th className="py-1.5 px-2 text-left">Value</th>
                      <th className="py-1.5 px-2 text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Avg Winning Grid</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] font-bold text-[#E10600]">
                          {avgWinningGrid !== null ? `P${avgWinningGrid.toFixed(1)}` : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">Average grid position of race winners</td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Pole → Win</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] font-bold text-[#E10600]">
                          {poleToWinConversion !== null ? `${poleToWinConversion.toFixed(1)}%` : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">Pole-sitter wins the race</td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Winning Team</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] text-white font-bold">
                          {mostCommonTeam
                            ? (constructorMap.get(mostCommonTeam[0])?.name ?? mostCommonTeam[0])
                            : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">
                        {mostCommonTeam ? `${mostCommonTeam[1]} win${mostCommonTeam[1] !== 1 ? "s" : ""}` : "—"}
                      </td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Winning Driver</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] text-white font-bold">
                          {mostCommonDriver
                            ? (driverMap.get(mostCommonDriver[0])?.familyName ?? mostCommonDriver[0])
                            : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">
                        {mostCommonDriver ? `${mostCommonDriver[1]} win${mostCommonDriver[1] !== 1 ? "s" : ""}` : "—"}
                      </td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Avg DNFs</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] font-bold text-[#E10600]">
                          {avgDNFs !== null ? avgDNFs.toFixed(1) : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">Average retirements per race</td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Avg Winner Margin</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] font-bold text-[#E10600]">
                          {avgWinnerMargin !== null ? `${avgWinnerMargin.toFixed(1)}s` : "N/A"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">Average winning gap to P2</td>
                    </tr>
                    <tr className={recordTableRowClass}>
                      <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Avg Safety Cars</td>
                      <td className="py-1.5 px-2">
                        <span className="text-[10px] font-bold text-[#E10600]">N/A</span>
                      </td>
                      <td className="py-1.5 px-2 text-right text-[9px] text-gray-500">Data not tracked historically</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Driver Specialists */}
            {recordTab === "specialists" && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3">Best Qualifiers</h4>
                  {bestQualifiers.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[400px]">
                        <thead>
                          <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-1.5 px-2 text-left">#</th>
                            <th className="py-1.5 px-2 text-center"></th>
                            <th className="py-1.5 px-2 text-left">Driver</th>
                            <th className="py-1.5 px-2 text-right">Avg Grid</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bestQualifiers.slice(0, 5).map((item, idx) => {
                            const dr = driverMap.get(item.driverId);
                            return (
                              <tr key={item.driverId} className={recordTableRowClass}>
                                <td className="py-1.5 px-2">
                                  <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                                </td>
                                <td className="py-1.5 px-2 text-center">
                                  <span className="text-[10px] text-[#A1A1AA]">—</span>
                                </td>
                                <td className="py-1.5 px-2">
                                  <Link to={`/drivers/${item.driverId}`} className="flex items-center gap-1.5 group">
                                    {dr?.nationalityImageUrl && (
                                      <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                    )}
                                    <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                      {dr ? dr.familyName : item.driverId}
                                    </span>
                                  </Link>
                                </td>
                                <td className="py-1.5 px-2 text-right">
                                  <span className="text-[10px] font-bold text-[#E10600]">P{item.avgGrid.toFixed(1)}</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#A1A1AA] text-xs">Insufficient data</p>
                  )}
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3">Best Podium Conversion</h4>
                  {podiumConversion.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[400px]">
                        <thead>
                          <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-1.5 px-2 text-left">#</th>
                            <th className="py-1.5 px-2 text-center"></th>
                            <th className="py-1.5 px-2 text-left">Driver</th>
                            <th className="py-1.5 px-2 text-right">Ratio</th>
                          </tr>
                        </thead>
                        <tbody>
                          {podiumConversion.slice(0, 5).map((item, idx) => {
                            const dr = driverMap.get(item.driverId);
                            return (
                              <tr key={item.driverId} className={recordTableRowClass}>
                                <td className="py-1.5 px-2">
                                  <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                                </td>
                                <td className="py-1.5 px-2 text-center">
                                  <span className="text-[10px] text-[#A1A1AA]">—</span>
                                </td>
                                <td className="py-1.5 px-2">
                                  <Link to={`/drivers/${item.driverId}`} className="flex items-center gap-1.5 group">
                                    {dr?.nationalityImageUrl && (
                                      <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                    )}
                                    <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                      {dr ? dr.familyName : item.driverId}
                                    </span>
                                  </Link>
                                </td>
                                <td className="py-1.5 px-2 text-right">
                                  <span className="text-[10px] font-bold text-[#E10600]">{item.conversion.toFixed(1)}x</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#A1A1AA] text-xs">Insufficient data</p>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">Record</th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">Streak</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Consecutive Wins</td>
                        <td className="py-1.5 px-2">
                          {mostConsecutiveWins ? (() => {
                            const dr = driverMap.get(mostConsecutiveWins.driverId);
                            return (
                              <Link to={`/drivers/${mostConsecutiveWins.driverId}`} className="text-[11px] font-bold uppercase text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {dr ? `${dr.givenName} ${dr.familyName}` : mostConsecutiveWins.driverId}
                              </Link>
                            );
                          })() : (
                            <span className="text-[10px] text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{mostConsecutiveWins?.streak ?? "—"}</span>
                        </td>
                      </tr>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Consecutive Poles</td>
                        <td className="py-1.5 px-2">
                          {mostConsecutivePoles ? (() => {
                            const dr = driverMap.get(mostConsecutivePoles.driverId);
                            return (
                              <Link to={`/drivers/${mostConsecutivePoles.driverId}`} className="text-[11px] font-bold uppercase text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {dr ? `${dr.givenName} ${dr.familyName}` : mostConsecutivePoles.driverId}
                              </Link>
                            );
                          })() : (
                            <span className="text-[10px] text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{mostConsecutivePoles?.streak ?? "—"}</span>
                        </td>
                      </tr>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Consecutive Podiums</td>
                        <td className="py-1.5 px-2">
                          {mostConsecutivePodiums ? (() => {
                            const dr = driverMap.get(mostConsecutivePodiums.driverId);
                            return (
                              <Link to={`/drivers/${mostConsecutivePodiums.driverId}`} className="text-[11px] font-bold uppercase text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {dr ? `${dr.givenName} ${dr.familyName}` : mostConsecutivePodiums.driverId}
                              </Link>
                            );
                          })() : (
                            <span className="text-[10px] text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{mostConsecutivePodiums?.streak ?? "—"}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Team Specialists */}
            {recordTab === "teams" && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3">Team Dominance Ranking</h4>
                  {teamDominance.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs min-w-[400px]">
                        <thead>
                          <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                            <th className="py-1.5 px-2 text-left">#</th>
                            <th className="py-1.5 px-2 text-center"></th>
                            <th className="py-1.5 px-2 text-left">Team</th>
                            <th className="py-1.5 px-2 text-right">Wins</th>
                            <th className="py-1.5 px-2 text-right">Win %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {teamDominance.slice(0, 8).map((item, idx) => {
                            const cons = constructorMap.get(item.constructorId);
                            const teamColor = cons?.colorCode || "#E10600";
                            return (
                              <tr key={item.constructorId} className={recordTableRowClass}>
                                <td className="py-1.5 px-2">
                                  <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                                </td>
                                <td className="py-1.5 px-2 text-center">
                                  <span className="text-[10px] text-[#A1A1AA]">—</span>
                                </td>
                                <td className="py-1.5 px-2">
                                  <Link to={`/teams/${item.constructorId}`} className="flex items-center gap-1.5 group">
                                    {cons?.logoUrl ? (
                                      <img src={cons.logoUrl} alt={cons.name} className="w-4 h-4 object-contain shrink-0" />
                                    ) : (
                                      <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
                                    )}
                                    <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                      {cons?.name || item.constructorId}
                                    </span>
                                  </Link>
                                </td>
                                <td className="py-1.5 px-2 text-right">
                                  <span className="text-[10px] font-bold text-[#E10600]">{item.wins}</span>
                                </td>
                                <td className="py-1.5 px-2 text-right">
                                  <span className="text-[10px] text-gray-400">{item.winPct.toFixed(0)}%</span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#A1A1AA] text-xs">No team data available</p>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">Record</th>
                        <th className="py-1.5 px-2 text-left">Team</th>
                        <th className="py-1.5 px-2 text-right">Streak</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Consecutive Team Wins</td>
                        <td className="py-1.5 px-2">
                          {mostConsecutiveTeamWins ? (() => {
                            const cons = constructorMap.get(mostConsecutiveTeamWins.constructorId);
                            return (
                              <Link to={`/teams/${mostConsecutiveTeamWins.constructorId}`} className="text-[11px] font-bold uppercase text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {cons?.name || mostConsecutiveTeamWins.constructorId}
                              </Link>
                            );
                          })() : (
                            <span className="text-[10px] text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{mostConsecutiveTeamWins?.streak ?? "—"}</span>
                        </td>
                      </tr>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Most Consecutive Team Poles</td>
                        <td className="py-1.5 px-2">
                          {mostConsecutiveTeamPoles ? (() => {
                            const cons = constructorMap.get(mostConsecutiveTeamPoles.constructorId);
                            return (
                              <Link to={`/teams/${mostConsecutiveTeamPoles.constructorId}`} className="text-[11px] font-bold uppercase text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {cons?.name || mostConsecutiveTeamPoles.constructorId}
                              </Link>
                            );
                          })() : (
                            <span className="text-[10px] text-[#A1A1AA]">—</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{mostConsecutiveTeamPoles?.streak ?? "—"}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3">Team Era Breakdown</h4>
                  {teamEraBreakdown.length > 0 ? (
                    <div className="space-y-4">
                      {teamEraBreakdown.map((era) => (
                        <div key={era.decade}>
                          <p className="text-[11px] font-bold text-white font-display mb-2">{era.decade}</p>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs min-w-[400px]">
                              <thead>
                                <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                                  <th className="py-1.5 px-2 text-left">Team</th>
                                  <th className="py-1.5 px-2 text-center"></th>
                                  <th className="py-1.5 px-2 text-right">Wins</th>
                                </tr>
                              </thead>
                              <tbody>
                                {era.teams.map((t) => {
                                  const cons = constructorMap.get(t.constructorId);
                                  const teamColor = cons?.colorCode || "#E10600";
                                  return (
                                    <tr key={t.constructorId} className={recordTableRowClass}>
                                      <td className="py-1.5 px-2">
                                        <Link to={`/teams/${t.constructorId}`} className="flex items-center gap-1.5 group">
                                          {cons?.logoUrl ? (
                                            <img src={cons.logoUrl} alt={cons.name} className="w-4 h-4 object-contain shrink-0" />
                                          ) : (
                                            <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
                                          )}
                                          <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                            {cons?.name || t.constructorId}
                                          </span>
                                        </Link>
                                      </td>
                                      <td className="py-1.5 px-2 text-center">
                                        <span className="text-[10px] text-[#A1A1AA]">—</span>
                                      </td>
                                      <td className="py-1.5 px-2 text-right">
                                        <span className="text-[10px] font-bold text-[#E10600]">{t.wins}</span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#A1A1AA] text-xs">No era data available</p>
                  )}
                </div>
              </div>
            )}

            {/* Master Rankings */}
            {recordTab === "master" && (
              <div className="overflow-x-auto">
                {masterRankings.length > 0 ? (
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">#</th>
                        <th className="py-1.5 px-2 text-center"></th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">W</th>
                        <th className="py-1.5 px-2 text-right">P</th>
                        <th className="py-1.5 px-2 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {masterRankings.slice(0, 20).map((item, idx) => {
                        const dr = driverMap.get(item.driverId);
                        return (
                          <tr key={item.driverId} className={recordTableRowClass}>
                            <td className="py-1.5 px-2">
                              <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <span className="text-[10px] text-[#A1A1AA]">—</span>
                            </td>
                            <td className="py-1.5 px-2">
                              <Link to={`/drivers/${item.driverId}`} className="flex items-center gap-1.5 group">
                                {dr?.nationalityImageUrl && (
                                  <img src={dr.nationalityImageUrl} alt="" className="w-4 h-3 object-contain shrink-0" />
                                )}
                                <span className="text-[11px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {dr ? dr.familyName : item.driverId}
                                </span>
                              </Link>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] text-gray-400">{item.wins}</span>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] text-gray-400">{item.podiums}</span>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-[10px] font-bold text-[#E10600]">{Math.round(item.score)}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-[#A1A1AA] text-xs text-center py-6">No ranking data available.</p>
                )}
              </div>
            )}

            {/* Prestige Score */}
            {recordTab === "prestige" && (
              <div className="space-y-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs min-w-[400px]">
                    <thead>
                      <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">Metric</th>
                        <th className="py-1.5 px-2 text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Years on Calendar</td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{yearsOnCalendar}</span>
                          <span className="text-[9px] text-gray-500 ml-2">since {Math.min(...races.map((r) => r.season))}</span>
                        </td>
                      </tr>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Champions Won Here</td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{championsHere}</span>
                          <span className="text-[9px] text-gray-500 ml-2">race won by eventual WDC</span>
                        </td>
                      </tr>
                      <tr className={recordTableRowClass}>
                        <td className="py-1.5 px-2 text-[11px] font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Circuit Prestige Score</td>
                        <td className="py-1.5 px-2 text-right">
                          <span className="text-[10px] font-bold text-[#E10600]">{prestigeScore}</span>
                          <span className="text-[9px] text-gray-500 ml-2">{yearsOnCalendar} × 5 + {championsHere} × 25</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3">Seasons on Calendar</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs min-w-[400px]">
                      <thead>
                        <tr className={recordTableHeadClass} style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-1.5 px-2 text-left">Season</th>
                          <th className="py-1.5 px-2 text-center"></th>
                          <th className="py-1.5 px-2 text-right">Champion Won</th>
                        </tr>
                      </thead>
                      <tbody>
                        {circuitSeasons.map((season) => {
                          const isChampionYear = (() => {
                            const race = races.find((r) => r.season === season && r.status === "completed");
                            if (!race) return false;
                            const winner = results.find((res) => res.raceId === race.id && res.position === 1);
                            if (!winner) return false;
                            const allSeasonResults = allResults.filter((r) => {
                              const rc = races.find((x) => x.id === r.raceId);
                              return rc && rc.season === season;
                            });
                            const points: Record<string, number> = {};
                            for (const r of allSeasonResults) points[r.driverId] = (points[r.driverId] || 0) + (r.points || 0);
                            const champ = Object.entries(points).sort(([, a], [, b]) => b - a);
                            return champ.length > 0 && champ[0][0] === winner.driverId;
                          })();
                          return (
                            <tr key={season} className={recordTableRowClass}>
                              <td className="py-1.5 px-2">
                                <span className="text-xs text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{season}</span>
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <span className="text-[10px] text-[#A1A1AA]">—</span>
                              </td>
                              <td className="py-1.5 px-2 text-right">
                                {isChampionYear ? (
                                  <span className="text-[10px] font-bold text-[#E10600]">Yes</span>
                                ) : (
                                  <span className="text-[10px] text-gray-500">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="p-6 border border-white/5 bg-[#111111]">
            <h3 className="font-display font-medium text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
              Grands Prix Hosted
            </h3>

            {races.length > 0 ? (
              <div className="space-y-3 text-xs">
                {races.map((rc) => {
                  const isCompleted = rc.status === "completed";
                  const top3 = results
                    .filter((r) => r.raceId === rc.id && r.position >= 1 && r.position <= 3)
                    .sort((a, b) => a.position - b.position);

                  return (
                    <Link
                      key={rc.id}
                      to={`/races/${rc.id}`}
                      className="flex items-center justify-between p-3 bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-left group"
                    >
                      <div className="min-w-0">
                        <span className="text-[9px] text-[#E10600] font-bold uppercase tracking-widest">ROUND {rc.round}</span>
                        <h4 className="font-display font-semibold text-sm text-white mt-0.5 group-hover:text-[#E10600] transition-colors">{rc.name}</h4>
                        <p className="text-[10px] text-[#A1A1AA] mt-1">{new Date(rc.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                        {isCompleted && top3.length === 3 && (
                          <div className="flex items-center gap-2 mt-2">
                            {top3.map((r) => {
                              const dr = driverMap.get(r.driverId);
                              const cons = constructorMap.get(r.constructorId);
                              const pos = r.position;
                              const medal = pos === 1 ? "text-yellow-500" : pos === 2 ? "text-gray-300" : "text-amber-600";
                              return (
                                <div key={r.id} className="flex items-center gap-1 text-[10px] bg-black/40 px-2 py-0.5 border border-white/5">
                                  <span className={`font-black ${medal}`}>P{pos}</span>
                                  <span className="text-white font-semibold">{dr?.code || r.driverId}</span>
                                  {cons?.logoUrl && (
                                    <img src={cons.logoUrl} alt={cons.name} className="w-3 h-3 object-contain" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <span className={`text-[10px] uppercase px-2.5 py-1 font-bold border shrink-0 ml-3 ${
                        isCompleted ? "bg-[#111111] text-[#A1A1AA] border-white/5" : "bg-[#E10600] text-white border-[#E10600]/20 animate-pulse"
                      }`}>
                        {rc.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-[#A1A1AA] text-xs">No actively scheduled races mapped to this track venue.</p>
            )}
          </div>

          {/* Circuit Winners Timeline */}
          <div className="border border-white/5 bg-[#111111]">
            <div className="px-3 py-2 border-b border-white/5">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Circuit Winners Timeline</h3>
            </div>
            {winnersTimeline.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                      <th className="py-1.5 px-2 text-left">Season</th>
                      <th className="py-1.5 px-2 text-left">Race</th>
                      <th className="py-1.5 px-2 text-left">Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {winnersTimeline.map(({ race, winner }) => {
                      const dr = driverMap.get(winner!.driverId);
                      return (
                        <tr
                          key={winner!.id}
                          onClick={() => navigate(`/races/${race.id}`)}
                          className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <td className="py-1.5 px-2">
                            <span className="text-xs font-black text-[#A1A1AA] tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{race.season}</span>
                          </td>
                          <td className="py-1.5 px-2">
                            <span className="text-[10px] text-white hover:text-[#E10600] transition-colors">{race.name}</span>
                          </td>
                          <td className="py-1.5 px-2">
                            <div className="flex items-center gap-2">
                              {dr?.nationalityImageUrl && <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />}
                              <span className="text-[11px] font-black uppercase tracking-widest text-white" style={{ fontFamily: "var(--font-display)" }}>
                                {dr?.familyName || winner!.driverId}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[#A1A1AA] py-4 px-3">No completed races with winners recorded.</p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
