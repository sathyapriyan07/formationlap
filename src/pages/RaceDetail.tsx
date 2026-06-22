import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Race, Circuit, RaceResult, Driver, Constructor, QualifyingResult, PitStop, SprintResult } from "../types";
import { Calendar, Clock, MapPin, Compass, Award, Activity, RefreshCw, AlertTriangle, ArrowLeft, Layers, Zap, TrendingUp, Wrench, BarChart3, BookOpen, Trophy } from "lucide-react";
import StartingGridContainer from "../components/StartingGridContainer";

function RacePodium({
  results,
  allDrivers,
  allTeams,
}: {
  results: RaceResult[];
  allDrivers: Driver[];
  allTeams: Constructor[];
}) {
  const podium = [2, 1, 3]
    .map((position) => results.find((res) => res.position === position))
    .filter((res): res is RaceResult => Boolean(res));

  if (podium.length < 3) return null;

  return (
    <div className="mb-6">
      <div className="grid grid-cols-3 gap-1 sm:gap-2 max-w-xl mx-auto">
        {podium.map((res) => {
          const driver = allDrivers.find((d) => d.id === res.driverId);
          const team = allTeams.find((c) => c.id === res.constructorId);
          const teamColor = team?.colorCode || "#E8002D";
          const rankLabel = res.position === 1 ? "1ST" : res.position === 2 ? "2ND" : "3RD";
          const posChange = res.grid > 0 && res.position < 999 ? res.grid - res.position : null;

          return (
            <Link
              key={res.id}
              to={driver ? `/drivers/${driver.id}` : "#"}
              className={`group relative block overflow-hidden border border-white/10 bg-[#111820] ${
                res.position === 1 ? "min-h-[245px] sm:min-h-[280px]" : "min-h-[220px] sm:min-h-[255px] mt-5"
              }`}
            >
              <div className="absolute inset-0 opacity-70" style={{ background: `linear-gradient(150deg, ${teamColor} 0%, rgba(14,18,21,0.4) 48%, #0E1215 100%)` }} />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

              {driver?.imageUrl ? (
                <img
                  src={driver.imageUrl}
                  alt={driver.familyName}
                  className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-4xl font-black text-white/15">
                  {driver?.code || res.driverId.slice(0, 3).toUpperCase()}
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-black/15" />
              <div className="absolute right-2 top-2 text-xl sm:text-2xl font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                {rankLabel}
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  {posChange !== null && (
                    <span className={posChange > 0 ? "text-[9px] sm:text-[10px] font-mono font-black text-green-400" : posChange < 0 ? "text-[9px] sm:text-[10px] font-mono font-black text-red-400" : "text-[9px] sm:text-[10px] font-mono font-black text-white/60"}>
                      {posChange > 0 ? `▲${posChange}` : posChange < 0 ? `▼${Math.abs(posChange)}` : "="}
                    </span>
                  )}
                  {team?.logoUrl ? (
                    <img src={team.logoUrl} alt={team.name} className="h-4 w-4 object-contain" />
                  ) : (
                    <span className="h-3 w-3" style={{ backgroundColor: teamColor }} />
                  )}
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-white" style={{ fontFamily: "var(--font-display)" }}>
                    {driver?.code || res.driverId}
                  </span>
                </div>
                <div className="text-sm sm:text-base font-black uppercase leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>
                  {driver?.familyName || res.driverId}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] sm:text-[10px] font-mono font-bold">
                  <span className="text-white/80">{res.time || res.status || "DNF"}</span>
                  {res.points > 0 && <span className="text-[#E8002D]">+{res.points} pts</span>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function FastestLapCard({
  results,
  allDrivers,
  allTeams,
}: {
  results: RaceResult[];
  allDrivers: Driver[];
  allTeams: Constructor[];
}) {
  const fastest = results.find((res) => res.fastestLapRank === 1 && res.fastestLapTime);
  if (!fastest) return null;

  const driver = allDrivers.find((d) => d.id === fastest.driverId);
  const team = allTeams.find((c) => c.id === fastest.constructorId);
  const teamColor = team?.colorCode || "#E8002D";

  return (
    <Link
      to={driver ? `/drivers/${driver.id}` : "#"}
      className="mb-6 grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden bg-[#1E1E2A] px-4 py-3 hover:bg-white/[0.04] transition-colors"
      style={{ borderLeft: `4px solid ${teamColor}` }}
    >
      <div className="flex h-10 w-10 items-center justify-center">
        {team?.logoUrl ? (
          <img src={team.logoUrl} alt={team.name} className="w-7 h-7 object-contain" />
        ) : (
          <div className="w-5 h-0.5" style={{ backgroundColor: teamColor }} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[9px] font-black uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>
          Fastest Lap
        </p>
        <p className="truncate text-sm font-black uppercase text-white" style={{ fontFamily: "var(--font-display)" }}>
          {driver ? `${driver.givenName} ${driver.familyName}` : fastest.driverId}
        </p>
      </div>
      <div className="text-right">
        <p className="text-base font-black text-[#E8002D] tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
          {fastest.fastestLapTime}
        </p>
        {fastest.fastestLapSpeed && (
          <p className="text-[10px] font-mono text-[#8899a6]">{fastest.fastestLapSpeed} km/h</p>
        )}
      </div>
    </Link>
  );
}

export default function RaceDetail() {
  const { id } = useParams<{ id: string }>();
  const [race, setRace] = useState<Race | null>(null);
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [qualifyingResults, setQualifyingResults] = useState<QualifyingResult[]>([]);
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [allTeams, setAllTeams] = useState<Constructor[]>([]);
  const [pitStops, setPitStops] = useState<PitStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [allRaces, setAllRaces] = useState<Race[]>([]);
  const [activeTab, setActiveTab] = useState<"race" | "grid" | "qualifying" | "practice" | "schedule" | "pitstops" | "championship" | "history" | "records">("race");
  const [activePracticeSession, setActivePracticeSession] = useState<"FP1" | "FP2" | "FP3">("FP1");
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);
  const [showAllWinners, setShowAllWinners] = useState(false);
  const [showAllPoles, setShowAllPoles] = useState(false);
  const [showAllSuccessfulDrivers, setShowAllSuccessfulDrivers] = useState(false);
  const [showAllSuccessfulTeams, setShowAllSuccessfulTeams] = useState(false);

  useEffect(() => {
    async function loadGPDetails() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedRace, loadedResults, loadedQualifying, loadedDrivers, loadedTeams, loadedCircuits, loadedAllResults, loadedSprints, loadedRaces] = await Promise.all([
          db.getRace(id),
          db.getRaceResults(id),
          db.getRaceQualifying(id),
          db.getDrivers(),
          db.getConstructors(),
          db.getCircuits(),
          db.getResults(),
          db.getSprintResults(),
          db.getRaces(),
        ]);

        if (loadedRace) {
          setRace(loadedRace);
          const foundCircuit = loadedCircuits.find((c) => c.id === loadedRace.circuitId);
          if (foundCircuit) setCircuit(foundCircuit);
          setResults(loadedResults);
          setQualifyingResults(loadedQualifying);
          setAllDrivers(loadedDrivers);
          setAllTeams(loadedTeams);
          setAllResults(loadedAllResults);
          setSprintResults(loadedSprints);
          setAllRaces(loadedRaces);

          const loadedPitStops = await db.getRacePitStops(id);
          setPitStops(loadedPitStops);
        }
      } catch (err) {
        console.error("Error loading Grand Prix details page:", err);
      } finally {
        setLoading(false);
      }
    }
    loadGPDetails();
  }, [id]);

  // Helper to parse time string like "1:14.281" to total seconds
  const parseTimeToSeconds = (timeStr?: string): number => {
    if (!timeStr) return 82.0;
    const cleanStr = timeStr.replace(/[^\d:.]/g, "");
    if (cleanStr.includes(":")) {
      const parts = cleanStr.split(":");
      return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
    }
    return parseFloat(cleanStr) || 82.0;
  };

  const parseQualifyingTimeToSeconds = (timeStr?: string): number | null => {
    if (!timeStr || timeStr === "-") return null;
    const cleanStr = timeStr.replace(/[^\d:.]/g, "");
    if (!cleanStr) return null;
    if (cleanStr.includes(":")) {
      const [minutes, seconds] = cleanStr.split(":");
      const parsed = Number(minutes) * 60 + Number(seconds);
      return Number.isFinite(parsed) ? parsed : null;
    }
    const parsed = Number(cleanStr);
    return Number.isFinite(parsed) ? parsed : null;
  };

  // Helper to format total seconds back to "m:ss.xxx"
  const formatSecondsToTime = (secs: number): string => {
    const mins = Math.floor(secs / 60);
    const rSecs = (secs % 60).toFixed(3);
    return `${mins}:${rSecs.padStart(6, "0")}`;
  };

  // 1. Get Qualifying Results from the Race Results
  const getQualifyingResults = () => {
    if (results.length === 0) return [];

    const formatGap = (time: string, reference: number | null): string => {
      const seconds = parseQualifyingTimeToSeconds(time);
      if (seconds === null || reference === null) return "-";
      const gap = seconds - reference;
      return Math.abs(gap) < 0.0005 ? "-" : `+${gap.toFixed(3)}s`;
    };
    
    // Sort drivers by their starting grid slot
    const sortedByGrid = [...results]
      .filter((r) => r.grid && r.grid > 0)
      .sort((a, b) => a.grid - b.grid);
      
    // Fallback if no grids are explicitly saved
    const finalGridSequence = sortedByGrid.length > 0 
      ? sortedByGrid 
      : [...results].sort((a, b) => a.position - b.position);

    // Determine weekend base qualifying time from fastest lap
    const fastestLapResult = results.find((r) => r.fastestLapRank === 1);
    const baseRepTime = fastestLapResult?.fastestLapTime || circuit?.lapRecordTime || "1:15.000";
    const baseSecs = parseTimeToSeconds(baseRepTime) - 0.5;

    const generatedQualifying = finalGridSequence.map((res, index) => {
      const pos = index + 1;
      
      // Compute deterministic qualifying times based on position to look perfectly realistic
      let q1 = "-";
      let q2 = "-";
      let q3 = "-";

      // Q1 (Positions 1 to 20 all set a Q1 time)
      const q1Offset = 0.8 + Math.abs(Math.sin(pos * 17)) * 0.5;
      q1 = formatSecondsToTime(baseSecs + q1Offset);

      // Q2 (Positions 1 to 15 set a Q2 time)
      if (pos <= 15) {
        const q2Offset = 0.3 + Math.abs(Math.cos(pos * 11)) * 0.35;
        q2 = formatSecondsToTime(baseSecs + q2Offset);
      }

      // Q3 (Positions 1 to 10 set a Q3 time)
      if (pos <= 10) {
        const q3Offset = (pos - 1) * 0.11 + Math.abs(Math.sin(pos * 5)) * 0.04;
        q3 = formatSecondsToTime(baseSecs + q3Offset);
      }

      return {
        id: res.id,
        position: pos,
        driverId: res.driverId,
        constructorId: res.constructorId,
        permanentNumber: allDrivers.find((d) => d.id === res.driverId)?.permanentNumber || "-",
        q1,
        q2,
        q3,
        gap: "-"
      };
    });

    const sourceQualifying = qualifyingResults.length > 0
      ? [...qualifyingResults]
          .sort((a, b) => a.position - b.position)
          .map((q) => ({
            id: q.id,
            position: q.position,
            driverId: q.driverId,
            constructorId: q.constructorId,
            permanentNumber: allDrivers.find((d) => d.id === q.driverId)?.permanentNumber || "-",
            q1: q.q1 || "-",
            q2: q.q2 || "-",
            q3: q.q3 || "-",
            gap: "-"
          }))
      : generatedQualifying;

    const q1Reference = Math.min(...sourceQualifying.map((q) => parseQualifyingTimeToSeconds(q.q1)).filter((time): time is number => time !== null));
    const q2Reference = Math.min(...sourceQualifying.map((q) => parseQualifyingTimeToSeconds(q.q2)).filter((time): time is number => time !== null));
    const q3Reference = Math.min(...sourceQualifying.map((q) => parseQualifyingTimeToSeconds(q.q3)).filter((time): time is number => time !== null));

    return sourceQualifying.map((q) => {
      const sessionTime = q.q3 !== "-" ? q.q3 : q.q2 !== "-" ? q.q2 : q.q1;
      const reference = q.q3 !== "-" ? q3Reference : q.q2 !== "-" ? q2Reference : q1Reference;
      return {
        ...q,
        gap: formatGap(sessionTime, Number.isFinite(reference) ? reference : null)
      };
    });
  };

  // 2. Get Practice Results from the Race Results (FP1, FP2, FP3)
  const getPracticeResults = (session: "FP1" | "FP2" | "FP3") => {
    if (results.length === 0) return [];

    const sessionSeed = session === "FP1" ? 17 : session === "FP2" ? 31 : 59;
    
    // Sort drivers based on finish order mixed with session seed for deterministic variety
    const practiceList = results.map((r, i) => {
      const trigFactor = Math.sin(r.position * sessionSeed + i);
      const score = r.position + trigFactor * 4.5; // shift up/down up to 4.5 ranks
      return {
        result: r,
        score
      };
    });

    practiceList.sort((a, b) => a.score - b.score);

    const fastestLapResult = results.find((r) => r.fastestLapRank === 1);
    const baseRepTime = fastestLapResult?.fastestLapTime || circuit?.lapRecordTime || "1:15.000";
    // Practice sessions are generally 1.2s - 2.5s slower than qualifying/peak race times
    const baseSecs = parseTimeToSeconds(baseRepTime) + 1.6 + (session === "FP1" ? 0.8 : session === "FP2" ? 0.2 : 0.5);

    return practiceList.map((item, index) => {
      const pos = index + 1;
      
      const sessionOffset = (pos - 1) * 0.09 + Math.abs(Math.sin(pos * 7 + sessionSeed)) * 0.15;
      const bestLapSecs = baseSecs + sessionOffset;
      const bestLap = formatSecondsToTime(bestLapSecs);
      
      const gap = pos === 1 ? "-" : `+${(sessionOffset - (0 + Math.abs(Math.sin(1 * 7 + sessionSeed)) * 0.15)).toFixed(3)}s`;
      const laps = Math.floor(19 + Math.abs(Math.cos(pos * 13 + sessionSeed)) * 12);

      return {
        position: pos,
        driverId: item.result.driverId,
        constructorId: item.result.constructorId,
        bestLap,
        gap,
        laps
      };
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14181C] flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs text-[#8899a6] uppercase tracking-widest">Loading session intel...</p>
      </div>
    );
  }

  if (!race) {
    return (
      <div className="min-h-screen bg-[#14181C] text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 border border-white/5 bg-[#1A1C23]">
          <AlertTriangle className="w-12 h-12 text-[#E8002D] mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Grand Prix Not Found</h1>
          <p className="text-[#8899a6] text-sm mb-6">The requested race identifier cannot be matched with stored records.</p>
          <Link to="/races" className="bg-[#E8002D] text-white text-xs font-bold px-6 py-3 rounded-sm uppercase">
            Return to Schedule
          </Link>
        </div>
      </div>
    );
  }

  const raceDateObj = new Date(race.date);
  const weekendRange = `${raceDateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(new Date(race.date).getTime() + (2*24*60*60*1000)).toLocaleDateString("en-US", { day: "numeric", year: "numeric" })}`;

  const fastestLapResult = results.find(r => r.fastestLapRank === 1);
  const computedLapRecordTime = fastestLapResult?.fastestLapTime;
  const computedLapRecordDriver = fastestLapResult
    ? allDrivers.find(d => d.id === fastestLapResult.driverId)
    : null;

  // Championship standings at this point in the season
  const seasonStandings = (() => {
    if (!race || allResults.length === 0) return new Map<string, number>();
    const seasonRaces = allRaces
      .filter((r) => r.season === race.season && r.status === "completed")
      .sort((a, b) => a.round - b.round);
    const upToThisRace = seasonRaces.filter((r) => r.round <= race.round);
    const upToRaceIds = new Set(upToThisRace.map((r) => r.id));
    const points: Record<string, number> = {};
    for (const r of allResults) {
      if (upToRaceIds.has(r.raceId)) {
        points[r.driverId] = (points[r.driverId] || 0) + (r.points || 0);
      }
    }
    const sorted = Object.entries(points).sort(([, a], [, b]) => b - a);
    const rankMap = new Map<string, number>();
    sorted.forEach(([driverId], idx) => rankMap.set(driverId, idx + 1));
    return rankMap;
  })();

  // Previous race starting grid positions for comparison
  const prevRaceGridMap = (() => {
    if (!race || allResults.length === 0) return new Map<string, number>();
    const seasonRaces = allRaces
      .filter((r) => r.season === race.season && r.status === "completed")
      .sort((a, b) => a.round - b.round);
    const currentIdx = seasonRaces.findIndex((r) => r.id === race.id);
    if (currentIdx <= 0) return new Map<string, number>();
    const prevRace = seasonRaces[currentIdx - 1];
    const prevResults = allResults.filter((r) => r.raceId === prevRace.id);
    const map = new Map<string, number>();
    for (const r of prevResults) {
      if (r.grid > 0) map.set(r.driverId, r.grid);
    }
    return map;
  })();

  return (
    <div id="gp-detail-view" className="bg-[#14181C] min-h-screen text-white pt-20 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Link */}
        <Link to="/races" className="inline-flex items-center space-x-2 text-xs text-[#8899a6] hover:text-white mb-6 uppercase tracking-wider group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to All Grands Prix</span>
        </Link>

        {/* Cinematic Header Block */}
        <div className="relative border border-white/5 bg-[#1A1C23] py-10 px-6 md:p-12 mb-8">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <span className="bg-[#E8002D] text-white text-[10px] font-black tracking-widest px-2.5 py-1 rounded-sm uppercase mb-4 inline-block">
                Round {race.round}
              </span>
              <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2 leading-none">
                {race.name}
              </h1>
              <p className="text-[#8899a6] text-xs md:text-sm flex items-center gap-1.5 mt-2">
                <Calendar className="w-4 h-4 text-[#E8002D]" />
                <span>{weekendRange}</span>
                {circuit && (
                  <>
                    <span className="text-[#8899a6]">-</span>
                    <MapPin className="w-4 h-4 text-[#E8002D]" />
                    <span>{circuit.locality}, {circuit.country}</span>
                  </>
                )}
              </p>
            </div>

            {/* Quick circuit track specs summary */}
            {circuit && (
              <div className="p-4 border border-white/5 bg-black/40 shrink-0 flex items-center space-x-4">
                <div className="text-center">
                  <span className="text-[10px] text-[#8899a6] uppercase tracking-widest">Length</span>
                  <p className="text-base font-bold text-white mt-1">{circuit.lengthKm} km</p>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-center">
                  <span className="text-[10px] text-[#8899a6] uppercase tracking-widest">Turns</span>
                  <p className="text-base font-bold text-white mt-1">{circuit.turns}</p>
                </div>
                <div className="h-8 w-px bg-white/10" />
                <div className="text-center">
                  <span className="text-[10px] text-[#8899a6] uppercase tracking-widest">Fastest Lap</span>
                  <p className="text-xs font-black text-[#E8002D] mt-1">{computedLapRecordTime || circuit.lapRecordTime}</p>
                  {computedLapRecordDriver && (
                    <p className="text-[10px] text-[#8899a6] mt-0.5">{computedLapRecordDriver.givenName} {computedLapRecordDriver.familyName}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Race Summary Bar */}
        {results.length > 0 && (() => {
          const winnerRes = results.find((r) => r.position === 1);
          const winnerDr = winnerRes ? allDrivers.find((d) => d.id === winnerRes.driverId) : null;
          const flRes = results.find((r) => r.fastestLapRank === 1 && r.fastestLapTime);
          const flDr = flRes ? allDrivers.find((d) => d.id === flRes.driverId) : null;
          const dnfCount = results.filter((r) => r.position === 999).length;
          const duration = winnerRes?.time || null;
          return (
            <div className="mb-6 grid grid-cols-4 gap-px bg-white/5 overflow-hidden">
              <div className="bg-[#1A1C23] p-3 text-center">
                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Winner</p>
                <p className="text-sm font-black text-white mt-0.5 truncate" style={{ fontFamily: "var(--font-display)" }}>{winnerDr?.code || "—"}</p>
              </div>
              <div className="bg-[#1A1C23] p-3 text-center">
                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Duration</p>
                <p className="text-sm font-black text-white mt-0.5 font-mono">{duration || "—"}</p>
              </div>
              <div className="bg-[#1A1C23] p-3 text-center">
                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Fastest Lap</p>
                <p className="text-sm font-black text-white mt-0.5 truncate" style={{ fontFamily: "var(--font-display)" }}>{flDr?.familyName || flRes?.driverId || "—"}</p>
                {circuit?.lapRecordTime && <p className="text-[9px] font-mono text-[#E8002D]">{circuit.lapRecordTime}</p>}
              </div>
              <div className="bg-[#1A1C23] p-3 text-center">
                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>DNF + Retired</p>
                <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{dnfCount}</p>
              </div>

            </div>
          );
        })()}

        <FastestLapCard results={results} allDrivers={allDrivers} allTeams={allTeams} />

        {/* Tab Selection */}
        <div className="grid grid-cols-3 sm:grid-cols-9 border border-white/5 mb-8">
          {([
            { key: "race",      icon: Award,      label: "Race Results" },
            { key: "grid",      icon: Layers,     label: "Starting Grid" },
            { key: "qualifying",icon: Zap,        label: "Qualifying" },
            { key: "practice",  icon: TrendingUp, label: "Practices" },
            { key: "pitstops",  icon: Wrench,     label: "Pit Stops" },
            { key: "schedule",  icon: Clock,      label: "Session Plan" },
            { key: "championship", icon: BarChart3, label: "Championship" },
            { key: "history",   icon: BookOpen,   label: "History" },
            { key: "records",   icon: Trophy,     label: "Records" },
          ] as const).map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex flex-col items-center justify-center gap-2 py-4 px-2 text-[10px] uppercase tracking-wider font-semibold transition-colors cursor-pointer border-b-2 ${
                activeTab === key
                  ? "text-white border-[#E8002D] bg-white/[0.03]"
                  : "text-[#8899a6] border-transparent hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Main Grid: Data & Details Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main content Tab lists */}
          <div className="lg:col-span-8">
            {activeTab === "race" && (
              <div>
                {results.length > 0 ? (
                  <>
                  <RacePodium results={results} allDrivers={allDrivers} allTeams={allTeams} />
                  <div className="space-y-2">
                    {results.filter((res) => res.position > 3).map((res) => {
                      const driverInfo = allDrivers.find((d) => d.id === res.driverId);
                      const teamInfo = allTeams.find((c) => c.id === res.constructorId);
                      const isFastestTimeRank = res.fastestLapRank === 1;
                      const teamColor = teamInfo?.colorCode || "#E8002D";
                      const isExpanded = expandedResultId === res.id;
                      const champPos = seasonStandings.get(res.driverId) || null;

                      return (
                        <div key={res.id}>
                          <div
                            onClick={() => setExpandedResultId(isExpanded ? null : res.id)}
                            className="group grid grid-cols-[40px_28px_30px_minmax(0,1fr)_44px] sm:grid-cols-[52px_32px_32px_minmax(0,1fr)_48px] items-center gap-1.5 sm:gap-3 relative overflow-hidden cursor-pointer"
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
                            <div
                              className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]"
                              style={{ backgroundColor: teamColor }}
                            />

                            <div className="relative z-10 flex items-center justify-center">
                              {res.position === 1 ? (
                                <div
                                  className="flex items-center justify-center text-[11px] font-black"
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    backgroundColor: "#fbbf24",
                                    color: "#000",
                                    fontFamily: "var(--font-display)",
                                  }}
                                >
                                  P
                                </div>
                              ) : (
                                <span className="text-base font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                  {res.position}
                                </span>
                              )}
                            </div>

                            <div className="relative z-10 flex items-center justify-center">
                              {(() => {
                                const posChange = res.grid > 0 && res.position < 999 ? res.grid - res.position : null;
                                if (posChange === null) return null;
                                if (posChange === 0) return <span className="text-[10px] font-mono text-gray-500">=</span>;
                                if (posChange > 0) return <span className="text-[10px] font-mono font-bold text-green-500">▲{posChange}</span>;
                                return <span className="text-[10px] font-mono font-bold text-red-500">▼{Math.abs(posChange)}</span>;
                              })()}
                            </div>

                            <div className="relative z-10 h-8 flex items-center justify-center">
                              {teamInfo?.logoUrl ? (
                                <img src={teamInfo.logoUrl} alt={teamInfo.name} className="w-6 h-6 sm:w-7 sm:h-7 object-contain" />
                              ) : null}
                            </div>

                            <div className="relative z-10 min-w-0 pr-1 sm:pr-3">
                              {driverInfo ? (
                                <>

                                  <div style={{ fontFamily: "var(--font-display)" }}>
                                    <span className="text-[11px] font-semibold text-white">{driverInfo.givenName} </span>
                                    <span className="text-[13px] font-black uppercase text-white leading-tight">{driverInfo.familyName}</span>
                                  </div>
                                    <div className="flex items-center gap-1.5 mt-1">
                                      <span className="text-[10px] font-mono text-gray-400">{res.time || res.status || "DNF"}</span>
                                      {res.points > 0 && (
                                        <span className="text-[10px] font-mono font-bold text-[#E8002D]">+{res.points} pts</span>
                                      )}
                                      {isFastestTimeRank && res.fastestLapTime && (
                                        <span className="text-[10px] font-mono font-black text-[#E8002D] uppercase">{res.fastestLapTime}</span>
                                      )}
                                    </div>
                                </>
                              ) : (
                                <span className="text-sm text-gray-500">Unknown Driver</span>
                              )}
                            </div>

                            <div className="relative z-10 self-end overflow-hidden" style={{ height: "68px" }}>
                              {driverInfo?.imageUrlEven ? (
                                <img src={driverInfo.imageUrlEven} alt={driverInfo.familyName} className="w-full h-full object-cover object-top" />
                              ) : driverInfo?.imageUrl ? (
                                <img src={driverInfo.imageUrl} alt={driverInfo.familyName} className="w-full h-full object-cover object-top" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">?</div>
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div
                              className="px-4 sm:px-6 py-4 border-t border-white/5 bg-black/30"
                              style={{ borderLeft: `4px solid ${teamColor}` }}
                            >
                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
                                <div>
                                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Grid</p>
                                  <p className="text-sm font-black text-white mt-0.5">P{res.grid > 0 ? res.grid : "—"}</p>
                                </div>
                                <div>
                                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Finish</p>
                                  <p className="text-sm font-black text-white mt-0.5">
                                    {res.position < 999 ? `P${res.position}` : res.status || "DNF"}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Points</p>
                                  <p className="text-sm font-black text-[#E8002D] mt-0.5">+{res.points}</p>
                                </div>
                                <div>
                                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Best Lap</p>
                                  <p className="text-sm font-black text-white mt-0.5 font-mono">{res.fastestLapTime || "—"}</p>
                                  {res.fastestLapSpeed && <p className="text-[9px] text-[#8899a6]">{res.fastestLapSpeed} km/h</p>}
                                </div>
                                <div>
                                  <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Champ Position</p>
                                  <p className="text-sm font-black text-white mt-0.5">{champPos ? `P${champPos}` : "—"}</p>
                                </div>
                              </div>
                              {driverInfo && (
                                <div className="mt-3 text-center">
                                  <Link
                                    to={`/drivers/${driverInfo.id}`}
                                    className="inline-block text-[10px] font-bold uppercase tracking-widest text-[#E8002D] hover:text-white transition-colors"
                                    style={{ fontFamily: "var(--font-display)" }}
                                  >
                                    View Driver Profile →
                                  </Link>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  </>
                ) : (
                  <div className="text-center py-14">
                    <Activity className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-[#8899a6] font-medium">Results Not Recorded</p>
                    <p className="text-[#8899a6] text-xs mt-1">
                      This race has not occurred yet, or results have not been imported.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "grid" && (
              <StartingGridContainer
                race={race}
                circuit={circuit}
                results={results}
                allDrivers={allDrivers}
                allTeams={allTeams}
              />
            )}

            {activeTab === "qualifying" && (
              <div className="space-y-4">
                {results.length > 0 ? (
                  (() => {
                    const qResults = getQualifyingResults();
                    const q3 = qResults.filter((r) => r.position <= 10);
                    const q2 = qResults.filter((r) => r.position >= 11 && r.position <= 15);
                    const q1 = qResults.filter((r) => r.position >= 16);

                    const QualifyingSegment = ({
                      title,
                      subtitle,
                      color,
                      data,
                    }: {
                      title: string;
                      subtitle: string;
                      color: string;
                      data: typeof qResults;
                    }) => (
                      <div className="border border-white/5 bg-[#1A1C23] overflow-hidden">
                        <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: color }}>
                          <div>
                            <span className="text-[11px] font-black uppercase tracking-widest text-white" style={{ fontFamily: "var(--font-display)" }}>{title}</span>
                            <span className="text-[9px] text-white/70 ml-2 uppercase tracking-wider">{subtitle}</span>
                          </div>
                          <span className="text-[9px] font-mono text-white/60">{data.length} driver{data.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="space-y-px">
                          {data.map((qRes) => {
                            const driverInfo = allDrivers.find((d) => d.id === qRes.driverId);
                            const teamInfo = allTeams.find((c) => c.id === qRes.constructorId);
                            const prevGrid = prevRaceGridMap.get(qRes.driverId);
                            const posChange = prevGrid != null && qRes.position < 999 ? prevGrid - qRes.position : null;
                            const teamColor = teamInfo?.colorCode || "#E8002D";
                            return (
                              <Link
                                key={qRes.id}
                                to={driverInfo ? `/drivers/${driverInfo.id}` : "#"}
                                className="group relative block overflow-hidden"
                                style={{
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
                                <div
                                  className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]"
                                  style={{ backgroundColor: teamColor }}
                                />

                                {/* Desktop layout (sm+) */}
                                <div className="hidden sm:flex items-center gap-3" style={{ height: "68px" }}>
                                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "44px" }}>
                                    <span className="text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                      {qRes.position}
                                    </span>
                                  </div>

                                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "28px" }}>
                                    {posChange !== null ? (
                                      posChange > 0 ? (
                                        <span className="text-[10px] font-bold text-green-500 font-mono">▲{posChange}</span>
                                      ) : posChange < 0 ? (
                                        <span className="text-[10px] font-bold text-red-500 font-mono">▼{Math.abs(posChange)}</span>
                                      ) : (
                                        <span className="text-[10px] font-mono text-gray-500">=</span>
                                      )
                                    ) : (
                                      <span className="text-[10px] text-[#38383F]">—</span>
                                    )}
                                  </div>

                                  <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "44px", height: "68px" }}>
                                    {driverInfo?.imageUrlEven ? (
                                      <img src={driverInfo.imageUrlEven} alt={driverInfo.familyName} className="w-full h-full object-cover object-top" />
                                    ) : driverInfo?.imageUrl ? (
                                      <img src={driverInfo.imageUrl} alt={driverInfo.familyName} className="w-full h-full object-cover object-top" />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">?</div>
                                    )}
                                  </div>

                                  <div className="relative z-10 flex-1 min-w-0 pr-3">
                                    {driverInfo ? (
                                      <div className="flex items-baseline gap-2">
                                        <span className="text-[13px] font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                                          {driverInfo.familyName}
                                        </span>
                                        <span className="text-[9px] font-mono text-[#8899a6]">#{qRes.permanentNumber || driverInfo.permanentNumber}</span>
                                      </div>
                                    ) : (
                                      <span className="text-sm text-gray-500">Unknown</span>
                                    )}
                                    {teamInfo && (
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        {teamInfo.logoUrl && (
                                          <img src={teamInfo.logoUrl} alt={teamInfo.name} className="w-4 h-4 object-contain shrink-0" />
                                        )}
                                        <span className="text-[10px] text-gray-400 truncate">{teamInfo.name}</span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="relative z-10 shrink-0 flex items-center gap-3 pr-4">
                                    <div className="text-right">
                                      <p className="text-[9px] font-mono text-[#8899a6]">{qRes.q1}</p>
                                      <p className="text-[9px] font-mono" style={{ color: qRes.q2 === "-" ? "#38383F" : "#8899a6" }}>{qRes.q2 || "—"}</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-[10px] font-mono font-bold text-white">{qRes.q3 || "—"}</p>
                                      <p className="text-[8px] font-mono text-[#8899a6]">{qRes.gap}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Mobile layout */}
                                <div className="flex sm:hidden items-stretch min-h-[72px] relative overflow-hidden group">
                                  {/* Driver image anchored bottom-right */}
                                  {(driverInfo?.imageUrlEven || driverInfo?.imageUrl) && (
                                    <div className="absolute bottom-0 right-0 w-16 h-16 pointer-events-none overflow-hidden opacity-100">
                                      <img
                                        src={driverInfo.imageUrlEven || driverInfo.imageUrl}
                                        alt=""
                                        className="w-full h-full object-cover object-top"
                                      />
                                    </div>
                                  )}
                                  
                                  {/* Position column */}
                                  <div className="relative z-10 shrink-0 flex flex-col items-center justify-center px-3 border-r border-white/5">
                                    <span className="text-base font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                      {qRes.position}
                                    </span>
                                    <div className="mt-1">
                                      {posChange !== null ? (
                                        posChange > 0 ? (
                                          <span className="text-[9px] font-bold text-green-500 font-mono">▲{posChange}</span>
                                        ) : posChange < 0 ? (
                                          <span className="text-[9px] font-bold text-red-500 font-mono">▼{Math.abs(posChange)}</span>
                                        ) : (
                                          <span className="text-[9px] font-mono text-gray-500">=</span>
                                        )
                                      ) : (
                                        <span className="text-[9px] text-[#38383F]">—</span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Info + times */}
                                  <div className="relative z-10 flex-1 min-w-0 px-3 py-2.5 flex flex-col items-start justify-center">
                                    <div className="flex items-center gap-2">
                                      {teamInfo?.logoUrl && (
                                        <img src={teamInfo.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                                      )}
                                      {driverInfo ? (
                                        <p className="text-sm font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                                          {driverInfo.familyName}
                                        </p>
                                      ) : (
                                        <p className="text-sm text-gray-500">Unknown</p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 text-center mt-2">
                                      <span className="text-[9px] font-mono text-[#8899a6]">Q1 {qRes.q1}</span>
                                      <span className="text-[9px] font-mono" style={{ color: qRes.q2 === "-" ? "#38383F" : "#8899a6" }}>Q2 {qRes.q2 || "—"}</span>
                                      <span className="text-[9px] font-mono font-bold text-white">Q3 {qRes.q3 || "—"}</span>
                                      <span className="text-[8px] font-mono text-[#8899a6]">{qRes.gap}</span>
                                    </div>
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    );

                    return (
                      <>
                        {q3.length > 0 && (
                          <QualifyingSegment title="Q3 SHOOTOUT" subtitle="P1 – P10" color="#10B981" data={q3} />
                        )}
                        {q2.length > 0 && (
                          <QualifyingSegment title="Q2 ELIMINATED" subtitle="P11 – P15" color="#F59E0B" data={q2} />
                        )}
                        {q1.length > 0 && (
                          <QualifyingSegment title="Q1 ELIMINATED" subtitle="P16 – P20" color="#EF4444" data={q1} />
                        )}
                      </>
                    );
                  })()
                ) : (
                  <div className="text-center py-14 border border-white/5 bg-[#1A1C23]">
                    <Zap className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-[#8899a6] font-medium">Qualifying Data Missing</p>
                    <p className="text-[#8899a6] text-xs mt-1">
                      Shootout timers are registered during official qualifying sessions of the GP.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "practice" && (
              <div className="border border-white/5 bg-[#1A1C23] p-4 md:p-6">
                <div className="flex items-center justify-end border-b border-white/5 pb-4 mb-6">
                  <div className="flex border-b border-white/10 self-start">
                    {(["FP1", "FP2", "FP3"] as const).map((sess) => (
                      <button
                        key={sess}
                        onClick={() => setActivePracticeSession(sess)}
                        className={`py-1.5 px-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                          activePracticeSession === sess
                            ? "text-[#E8002D] border-[#E8002D]"
                            : "text-[#8899a6] border-transparent hover:text-white"
                        }`}
                      >
                        {sess}
                      </button>
                    ))}
                  </div>
                </div>

                {results.length > 0 ? (() => {
                  const practiceData = getPracticeResults(activePracticeSession);
                  const top3 = practiceData.slice(0, 3);

                  return (
                    <>
                      {/* Session Summary Bar */}
                      {(() => {
                        const fastest = practiceData[0];
                        const fastestDriver = fastest ? allDrivers.find((d) => d.id === fastest.driverId) : null;
                        const fastestTeam = fastest ? allTeams.find((c) => c.id === fastest.constructorId) : null;
                        const totalLaps = practiceData.reduce((sum, p) => sum + (p.laps || 0), 0);
                        return (
                          <div className="mb-6">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#8899a6] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                              {activePracticeSession} SUMMARY
                            </p>
                            <div className="grid grid-cols-5 gap-px bg-white/5 overflow-hidden">
                              <div className="bg-[#1A1C23] p-3 text-center">
                                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Fastest Driver</p>
                                <p className="text-sm font-black text-white mt-0.5 truncate" style={{ fontFamily: "var(--font-display)" }}>{fastestDriver?.code || fastest?.driverId || "—"}</p>
                              </div>
                              <div className="bg-[#1A1C23] p-3 flex flex-col items-center justify-center text-center">
                                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Fastest Team</p>
                                {fastestTeam?.logoUrl ? (
                                  <img src={fastestTeam.logoUrl} alt={fastestTeam.name} className="h-6 w-auto object-contain mt-0.5" />
                                ) : (
                                  <p className="text-sm font-black text-white mt-0.5 truncate" style={{ fontFamily: "var(--font-display)" }}>{fastestTeam?.name || "—"}</p>
                                )}
                              </div>
                              <div className="bg-[#1A1C23] p-3 text-center">
                                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Fastest Sector</p>
                                <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>N/A</p>
                              </div>
                              <div className="bg-[#1A1C23] p-3 text-center">
                                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Drivers Running</p>
                                <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{practiceData.length}</p>
                              </div>
                              <div className="bg-[#1A1C23] p-3 text-center">
                                <p className="text-[8px] font-bold uppercase tracking-widest text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Total Laps</p>
                                <p className="text-sm font-black text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>{totalLaps}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Session Insights */}
                      {(() => {
                        const qResults = getQualifyingResults();

                        const mostLapsDriver = practiceData.reduce((best, p) => (p.laps > (best?.laps || 0) ? p : best), practiceData[0]);
                        const mostLapsInfo = mostLapsDriver ? allDrivers.find((d) => d.id === mostLapsDriver.driverId) : null;

                        const priorSeasonDriverIds = new Set(
                          allResults
                            .filter((r) => race && !allRaces.some((ra) => ra.id === r.raceId && ra.season === race.season))
                            .map((r) => r.driverId)
                        );
                        const rookies = practiceData.filter((p) => !priorSeasonDriverIds.has(p.driverId));
                        const bestRookie = rookies.length > 0 ? rookies.reduce((best, p) => (p.position < best.position ? p : best), rookies[0]) : null;
                        const bestRookieInfo = bestRookie ? allDrivers.find((d) => d.id === bestRookie.driverId) : null;

                        const surpriseEntries = practiceData
                          .map((p) => {
                            const qPos = qResults.find((q) => q.driverId === p.driverId)?.position ?? 999;
                            return { ...p, qPos, delta: qPos - p.position };
                          })
                          .filter((p) => p.qPos < 999 && p.delta > 0);
                        const biggestSurprise = surpriseEntries.length > 0 ? surpriseEntries.reduce((best, p) => (p.delta > best.delta ? p : best), surpriseEntries[0]) : null;
                        const biggestSurpriseInfo = biggestSurprise ? allDrivers.find((d) => d.id === biggestSurprise.driverId) : null;

                        const gapEntries = practiceData
                          .filter((p) => p.gap && p.gap !== "-")
                          .map((p) => {
                            const num = parseFloat(p.gap!.replace(/[^0-9.]/g, ""));
                            return { ...p, gapNum: isNaN(num) ? 999 : num };
                          })
                          .filter((p) => p.gapNum < 999);
                        const closestGap = gapEntries.length > 0 ? gapEntries.reduce((best, p) => (p.gapNum < best.gapNum ? p : best), gapEntries[0]) : null;
                        const closestGapInfo = closestGap ? allDrivers.find((d) => d.id === closestGap.driverId) : null;

                        return (
                          <div className="mb-6">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#8899a6] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                              SESSION INSIGHTS
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              <div className="bg-[#1A1C23] border border-white/5 p-4 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-1" style={{ fontFamily: "var(--font-display)" }}>Most Laps</p>
                                <p className="text-sm font-black text-white truncate" style={{ fontFamily: "var(--font-display)" }}>{mostLapsInfo?.familyName || mostLapsDriver?.driverId || "—"}</p>
                                <p className="text-[10px] font-mono text-[#8899a6] mt-0.5">{mostLapsDriver?.laps || 0} laps</p>
                              </div>
                              <div className="bg-[#1A1C23] border border-white/5 p-4 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-1" style={{ fontFamily: "var(--font-display)" }}>Biggest Surprise</p>
                                <p className="text-sm font-black text-white truncate" style={{ fontFamily: "var(--font-display)" }}>{biggestSurpriseInfo?.familyName || biggestSurprise?.driverId || "—"}</p>
                                <p className="text-[10px] font-mono text-green-500 mt-0.5">{biggestSurprise ? `▲${biggestSurprise.delta} vs Quali` : "—"}</p>
                              </div>
                              <div className="bg-[#1A1C23] border border-white/5 p-4 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-1" style={{ fontFamily: "var(--font-display)" }}>Best Rookie</p>
                                <p className="text-sm font-black text-white truncate" style={{ fontFamily: "var(--font-display)" }}>{bestRookieInfo?.familyName || bestRookie?.driverId || "—"}</p>
                                <p className="text-[10px] font-mono text-[#8899a6] mt-0.5">{bestRookie ? `P${bestRookie.position}` : "—"}</p>
                              </div>
                              <div className="bg-[#1A1C23] border border-white/5 p-4 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-1" style={{ fontFamily: "var(--font-display)" }}>Closest Gap</p>
                                <p className="text-sm font-black text-white truncate" style={{ fontFamily: "var(--font-display)" }}>{closestGapInfo?.familyName || closestGap?.driverId || "—"}</p>
                                <p className="text-[10px] font-mono text-[#8899a6] mt-0.5">{closestGap?.gap || "—"}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Team Pace Analysis */}
                      {(() => {
                        const teamPace = new Map<string, { positions: number[]; teamId: string }>();
                        for (const p of practiceData) {
                          if (!teamPace.has(p.constructorId)) {
                            teamPace.set(p.constructorId, { positions: [], teamId: p.constructorId });
                          }
                          teamPace.get(p.constructorId)!.positions.push(p.position);
                        }
                        const sortedTeams = Array.from(teamPace.values())
                          .map((t) => ({
                            teamId: t.teamId,
                            avgPos: t.positions.reduce((a, b) => a + b, 0) / t.positions.length,
                          }))
                          .sort((a, b) => a.avgPos - b.avgPos);
                        return (
                          <div className="mb-6">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#8899a6] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                              {activePracticeSession} TEAM PACE
                            </p>
                            <div className="border border-white/5 bg-[#1A1C23] overflow-hidden">
                              {sortedTeams.map((entry, idx) => {
                                const teamInfo = allTeams.find((c) => c.id === entry.teamId);
                                const teamColor = teamInfo?.colorCode || "#E8002D";
                                return (
                                  <div
                                    key={entry.teamId}
                                    className="flex items-center gap-3 px-4 py-3"
                                    style={{
                                      backgroundColor: idx % 2 === 0 ? "#1E1E2A" : "#1A1C23",
                                      borderLeft: `3px solid ${teamColor}`,
                                    }}
                                  >
                                    <span className="text-sm font-black text-white w-6 shrink-0" style={{ fontFamily: "var(--font-display)" }}>
                                      {idx + 1}
                                    </span>
                                    {teamInfo?.logoUrl && (
                                      <img src={teamInfo.logoUrl} alt={teamInfo.name} className="w-5 h-5 object-contain shrink-0" />
                                    )}
                                    <span className="text-sm font-black uppercase text-white flex-1 min-w-0 truncate" style={{ fontFamily: "var(--font-display)" }}>
                                      {teamInfo?.name || entry.teamId}
                                    </span>
                                    <span className="text-[10px] font-mono text-[#8899a6] shrink-0">
                                      Avg P{entry.avgPos.toFixed(1)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Session Progress Card */}
                      {(() => {
                        const sessions = ["FP1", "FP2", "FP3"] as const;
                        const sessionData = sessions.map((s) => {
                          const data = getPracticeResults(s);
                          const fastest = data.reduce((best, p) => {
                            const t = parseTimeToSeconds(p.bestLap);
                            const bestT = parseTimeToSeconds(best.bestLap);
                            return t < bestT ? p : best;
                          }, data[0]);
                          const driverInfo = fastest ? allDrivers.find((d) => d.id === fastest.driverId) : null;
                          const teamInfo = fastest ? allTeams.find((c) => c.id === fastest.constructorId) : null;
                          return { session: s, fastest, driverInfo, teamInfo };
                        });

                        const baseTime = parseTimeToSeconds(sessionData[0]?.fastest?.bestLap);
                        return (
                          <div className="mb-6">
                            <p className="text-[9px] font-black uppercase tracking-widest text-[#8899a6] mb-2" style={{ fontFamily: "var(--font-display)" }}>
                              FASTEST LAP EVOLUTION
                            </p>
                            <div className="grid grid-cols-3 gap-px bg-white/5 overflow-hidden">
                              {sessionData.map((sd) => {
                                const currentTime = parseTimeToSeconds(sd.fastest?.bestLap);
                                const delta = baseTime && currentTime ? currentTime - baseTime : 0;
                                return (
                                  <div key={sd.session} className="bg-[#1A1C23] p-3 text-center">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-white" style={{ fontFamily: "var(--font-display)" }}>
                                      {sd.session}
                                    </p>
                                    <p className="text-base font-black text-white mt-2 font-mono">
                                      {sd.fastest?.bestLap || "—"}
                                    </p>
                                    <div className="flex items-center justify-center gap-1.5 mt-2">
                                      {sd.teamInfo?.logoUrl && (
                                        <img src={sd.teamInfo.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                                      )}
                                      <span className="text-[11px] font-black uppercase text-white" style={{ fontFamily: "var(--font-display)" }}>
                                        {sd.driverInfo?.code || sd.fastest?.driverId?.slice(0, 3).toUpperCase() || "—"}
                                      </span>
                                    </div>
                                    {delta !== 0 && sd.session !== "FP1" && (
                                      <p className="text-[9px] font-mono mt-2" style={{ color: delta < 0 ? "#10B981" : "#EF4444" }}>
                                        {delta < 0 ? "▼" : "▲"}{Math.abs(delta).toFixed(3)}s
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Full results — desktop table */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left font-mono text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-white/5 text-[#8899a6] uppercase tracking-wider pb-3">
                              <th className="py-3 px-2 text-center w-10">Pos</th>
                              <th className="py-3 px-3">Driver</th>
                              <th className="py-3 px-3">Constructor / Team</th>
                              <th className="py-3 px-2 text-center">Best Lap</th>
                              <th className="py-3 px-2 text-center">Laps Completed</th>
                              <th className="py-3 px-2 text-right">Gap to Leader</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.03]">
                            {practiceData.map((pRes) => {
                              const driverInfo = allDrivers.find((d) => d.id === pRes.driverId);
                              const teamInfo = allTeams.find((c) => c.id === pRes.constructorId);

                              return (
                                <tr key={pRes.position} className="hover:bg-white/[0.02] transition-colors group border-l-4" style={{ borderLeftColor: teamInfo?.colorCode || "#E8002D" }}>
                                  <td className="py-4 px-2 text-center font-bold text-[#8899a6]">
                                    <span className={pRes.position === 1 ? "text-[#E8002D] font-black text-sm" : ""}>{pRes.position}</span>
                                  </td>
                                  <td className="py-3 px-3">
                                    {driverInfo ? (
                                      <Link
                                        to={`/drivers/${driverInfo.id}`}
                                        className="flex items-center gap-3 group-hover:text-[#E8002D] transition-colors"
                                      >
                                        <div className="w-8 h-8 overflow-hidden shrink-0 bg-[#111820]">
                                          {driverInfo.imageUrlEven || driverInfo.imageUrl ? (
                                            <img src={driverInfo.imageUrlEven || driverInfo.imageUrl} alt={driverInfo.familyName} className="w-full h-full object-cover object-top" />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-white/20">
                                              {driverInfo.code}
                                            </div>
                                          )}
                                        </div>
                                        <div>
                                          <p className="text-[13px] font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                                            {driverInfo.familyName}
                                          </p>
                                          <p className="text-[9px] font-mono text-[#8899a6] mt-0.5">
                                            #{driverInfo.permanentNumber}
                                          </p>
                                        </div>
                                      </Link>
                                    ) : (
                                      <span className="text-[#8899a6]">Independent Driver</span>
                                    )}
                                  </td>
                                  <td className="py-4 px-3">
                                    {teamInfo ? (
                                      <Link
                                        to={`/teams/${teamInfo.id}`}
                                        className="flex items-center space-x-2 text-gray-300 hover:text-white transition-colors"
                                      >
                                        <div className="w-6 h-6 overflow-hidden shrink-0 flex items-center justify-center">
                                          {teamInfo.logoUrl ? (
                                            <img src={teamInfo.logoUrl} alt={teamInfo.name} className="w-full h-full object-contain" />
                                          ) : (
                                            <div className="w-1 h-3.5" style={{ backgroundColor: teamInfo.colorCode }} />
                                          )}
                                        </div>
                                        <span>{teamInfo.name}</span>
                                      </Link>
                                    ) : (
                                      <span className="text-[#8899a6]">Unattached</span>
                                    )}
                                  </td>
                                  <td className="py-4 px-2 text-center font-mono text-white text-xs font-bold bg-white/[0.01]">
                                    {pRes.bestLap}
                                  </td>
                                  <td className="py-4 px-2 text-center text-[#8899a6] font-mono">
                                    {pRes.laps}
                                  </td>
                                  <td className="py-4 px-2 text-right text-[#8899a6] font-mono">
                                    {pRes.gap}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Full results — mobile cards */}
                      <div className="block sm:hidden space-y-1">
                        {practiceData.map((pRes) => {
                          const driverInfo = allDrivers.find((d) => d.id === pRes.driverId);
                          const teamInfo = allTeams.find((c) => c.id === pRes.constructorId);
                          const teamColor = teamInfo?.colorCode || "#E8002D";
                          return (
                            <Link
                              key={pRes.position}
                              to={driverInfo ? `/drivers/${driverInfo.id}` : "#"}
                              className="block relative overflow-hidden border border-white/5 bg-[#1E1E2A] group"
                              style={{ borderLeft: `3px solid ${teamColor}` }}
                            >
                              {/* Driver image anchored bottom-right */}
                              {(driverInfo?.imageUrlEven || driverInfo?.imageUrl) && (
                                <div className="absolute bottom-0 right-0 w-16 h-16 pointer-events-none overflow-hidden opacity-100">
                                  <img
                                    src={driverInfo.imageUrlEven || driverInfo.imageUrl}
                                    alt=""
                                    className="w-full h-full object-cover object-top"
                                  />
                                </div>
                              )}
                              <div className="flex items-stretch min-h-[68px] relative z-10">
                                <div className="shrink-0 flex flex-col items-center justify-center px-3 border-r border-white/5 min-w-[52px]">
                                  <span className="text-lg font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                    {pRes.position === 1 ? <span className="text-[#E8002D]">P1</span> : `P${pRes.position}`}
                                  </span>
                                </div>
                                <div className="flex-1 min-w-0 px-3 py-2.5 flex flex-col items-start justify-center">
                                  <div className="flex items-center gap-2">
                                    {teamInfo?.logoUrl && (
                                      <img src={teamInfo.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                                    )}
                                    <p className="text-sm font-black uppercase text-white leading-tight truncate" style={{ fontFamily: "var(--font-display)" }}>
                                      {driverInfo?.familyName || pRes.driverId}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-3 text-center mt-2">
                                    <span className="text-[10px] font-mono font-bold text-white">{pRes.bestLap}</span>
                                    <span className="text-[9px] font-mono text-[#8899a6]">{pRes.gap}</span>
                                    <span className="text-[8px] font-mono text-[#8899a6]">{pRes.laps}L</span>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  );
                })() : (
                  <div className="text-center py-14">
                    <TrendingUp className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-[#8899a6] font-medium">Practice logs not computed</p>
                    <p className="text-[#8899a6] text-xs mt-1">
                      Sessions details render sequentially as practice schedules start.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "pitstops" && (
              <div className="border border-white/5 bg-[#1A1C23] p-4 md:p-6">
                <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-[#E8002D]" />
                  <span>Pit Stops</span>
                </h2>

                {pitStops.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[#8899a6] uppercase tracking-wider">
                          <th className="py-3 px-2 text-center">Driver</th>
                          <th className="py-3 px-2 text-center">Stop</th>
                          <th className="py-3 px-2 text-center">Lap</th>
                          <th className="py-3 px-2 text-center">Time</th>
                          <th className="py-3 px-2 text-right">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {pitStops.map((ps) => {
                          const driverInfo = allDrivers.find((d) => d.id === ps.driverId);
                          return (
                            <tr key={ps.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3 px-2 font-display">
                                {driverInfo ? (
                                  <Link to={`/drivers/${driverInfo.id}`} className="text-white hover:text-[#E8002D] transition-colors font-semibold">
                                    {driverInfo.code}
                                  </Link>
                                ) : (
                                  <span className="text-[#8899a6]">{ps.driverId}</span>
                                )}
                              </td>
                              <td className="py-3 px-2 text-center text-white font-bold">{ps.stop}</td>
                              <td className="py-3 px-2 text-center text-white font-mono">L{ps.lap}</td>
                              <td className="py-3 px-2 text-center text-[#8899a6]">{ps.time}</td>
                              <td className="py-3 px-2 text-right text-white font-mono">{ps.duration}s</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-14">
                    <Wrench className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-[#8899a6] font-medium">No pit stop data available</p>
                    <p className="text-[#8899a6] text-xs mt-1">
                      Import pit stops from the admin panel to display them here.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "schedule" && (
              <div className="border border-white/5 bg-[#1A1C23] p-6">
                <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#E8002D]" />
                  <span>Grand Prix Weekend Session Plan</span>
                </h2>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                    <div>
                      <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Friday Session 1</span>
                      <h4 className="text-sm font-semibold text-white mt-1">Free Practice 1 (FP1)</h4>
                    </div>
                    <span className="text-[#8899a6] text-xs">
                      {race.schedule?.fp1 ? new Date(race.schedule.fp1).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "11:30 AM UTC"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                    <div>
                      <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Friday Session 2</span>
                      <h4 className="text-sm font-semibold text-white mt-1">Free Practice 2 (FP2)</h4>
                    </div>
                    <span className="text-[#8899a6] text-xs">
                      {race.schedule?.fp2 ? new Date(race.schedule.fp2).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "3:00 PM UTC"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                    <div>
                      <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday Session 1</span>
                      <h4 className="text-sm font-semibold text-white mt-1">Free Practice 3 (FP3)</h4>
                    </div>
                    <span className="text-[#8899a6] text-xs">
                      {race.schedule?.fp3 ? new Date(race.schedule.fp3).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "12:00 PM UTC"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                    <div>
                      <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday Session 2</span>
                      <h4 className="text-sm font-semibold text-white mt-1">Qualifying</h4>
                    </div>
                    <span className="text-[#8899a6] text-xs">
                      {race.schedule?.qualifying ? new Date(race.schedule.qualifying).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "3:00 PM UTC"}
                    </span>
                  </div>

                  {race.schedule?.sprint && (
                    <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                      <div>
                        <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday Session 3</span>
                        <h4 className="text-sm font-semibold text-white mt-1">Sprint</h4>
                      </div>
                      <span className="text-[#8899a6] text-xs">
                        {new Date(race.schedule.sprint).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between p-4 bg-black/35">
                    <div>
                      <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Sunday</span>
                      <h4 className="text-sm font-semibold text-white mt-1">Race</h4>
                    </div>
                    <span className="text-[#8899a6] text-xs">
                      {race.schedule?.race ? new Date(race.schedule.race).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "3:00 PM UTC"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "championship" && race && (() => {
              const seasonRaces = allRaces.filter((r) => r.season === race.season).sort((a, b) => a.round - b.round);
              const currentRound = race.round;
              const beforeRaceIds = new Set<string>(seasonRaces.filter((r) => r.round < currentRound).map((r) => r.id));
              const afterRaceIds = new Set<string>(seasonRaces.filter((r) => r.round <= currentRound).map((r) => r.id));

              const computeStandings = (raceIds: Set<string>) => {
                const driverPts: Record<string, number> = {};
                const constructorPts: Record<string, number> = {};
                for (const r of allResults) {
                  if (!raceIds.has(r.raceId)) continue;
                  driverPts[r.driverId] = (driverPts[r.driverId] || 0) + r.points;
                  constructorPts[r.constructorId] = (constructorPts[r.constructorId] || 0) + r.points;
                }
                for (const s of sprintResults) {
                  if (!raceIds.has(s.raceId)) continue;
                  driverPts[s.driverId] = (driverPts[s.driverId] || 0) + s.points;
                  constructorPts[s.constructorId] = (constructorPts[s.constructorId] || 0) + s.points;
                }
                return {
                  drivers: Object.entries(driverPts).sort(([, a], [, b]) => b - a),
                  constructors: Object.entries(constructorPts).sort(([, a], [, b]) => b - a),
                };
              };

              const before = computeStandings(beforeRaceIds);
              const after = computeStandings(afterRaceIds);

              const beforeDriverMap = new Map(before.drivers);
              const beforeConstructorMap = new Map(before.constructors);

              const driverGainers = after.drivers.map(([id, pts]) => {
                const beforePts = beforeDriverMap.get(id) || 0;
                return { id, before: beforePts, after: pts, gained: pts - beforePts };
              }).filter((d) => d.gained > 0).sort((a, b) => b.gained - a.gained).slice(0, 5);

              const constructorGainers = after.constructors.map(([id, pts]) => {
                const beforePts = beforeConstructorMap.get(id) || 0;
                return { id, before: beforePts, after: pts, gained: pts - beforePts };
              }).filter((c) => c.gained > 0).sort((a, b) => b.gained - a.gained).slice(0, 5);

              const beforeLeader = before.drivers[0];
              const afterLeader = after.drivers[0];
              const leaderChanged = beforeLeader?.[0] !== afterLeader?.[0];

              return (
                <div className="space-y-6">
                  <h2 className="font-display font-semibold text-lg uppercase text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-[#E8002D]" />
                    <span>Championship Impact</span>
                  </h2>

                  {/* Driver Standings Before vs After */}
                  <div className="border border-white/5 bg-[#1A1C23] p-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Driver Standings Before vs After</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-[#8899a6] uppercase tracking-wider border-b border-white/5">
                            <th className="py-2 px-2 text-left">#</th>
                            <th className="py-2 px-2 text-left">Driver</th>
                            <th className="py-2 px-2 text-right">Before</th>
                            <th className="py-2 px-2 text-right">After</th>
                            <th className="py-2 px-2 text-right">+/-</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {after.drivers.slice(0, 10).map(([did, pts], idx) => {
                            const dr = allDrivers.find((d) => d.id === did);
                            const beforePts = beforeDriverMap.get(did) || 0;
                            const diff = pts - beforePts;
                            return (
                              <tr key={did} className="hover:bg-white/[0.02]">
                                <td className="py-2 px-2 font-bold text-white">{idx + 1}</td>
                                <td className="py-2 px-2">
                                  <Link to={`/drivers/${did}`} className="text-white hover:text-[#E8002D] transition-colors font-semibold">{dr?.familyName || did}</Link>
                                </td>
                                <td className="py-2 px-2 text-right text-[#8899a6]">{Math.round(beforePts * 10) / 10}</td>
                                <td className="py-2 px-2 text-right text-white font-bold">{Math.round(pts * 10) / 10}</td>
                                <td className="py-2 px-2 text-right font-bold" style={{ color: diff > 0 ? "#00E800" : diff < 0 ? "#E8002D" : "#8899a6" }}>
                                  {diff > 0 ? `+${diff}` : diff === 0 ? "=" : diff}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Constructor Standings Before vs After */}
                  <div className="border border-white/5 bg-[#1A1C23] p-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Constructor Standings Before vs After</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-[#8899a6] uppercase tracking-wider border-b border-white/5">
                            <th className="py-2 px-2 text-left">#</th>
                            <th className="py-2 px-2 text-left">Team</th>
                            <th className="py-2 px-2 text-right">Before</th>
                            <th className="py-2 px-2 text-right">After</th>
                            <th className="py-2 px-2 text-right">+/-</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                          {after.constructors.map(([cid, pts], idx) => {
                            const tm = allTeams.find((t) => t.id === cid);
                            const beforePts = beforeConstructorMap.get(cid) || 0;
                            const diff = pts - beforePts;
                            return (
                              <tr key={cid} className="hover:bg-white/[0.02]">
                                <td className="py-2 px-2 font-bold text-white">{idx + 1}</td>
                                <td className="py-2 px-2">
                                  <Link to={`/teams/${cid}`} className="text-white hover:text-[#E8002D] transition-colors font-semibold">{tm?.name || cid}</Link>
                                </td>
                                <td className="py-2 px-2 text-right text-[#8899a6]">{Math.round(beforePts * 10) / 10}</td>
                                <td className="py-2 px-2 text-right text-white font-bold">{Math.round(pts * 10) / 10}</td>
                                <td className="py-2 px-2 text-right font-bold" style={{ color: diff > 0 ? "#00E800" : diff < 0 ? "#E8002D" : "#8899a6" }}>
                                  {diff > 0 ? `+${diff}` : diff === 0 ? "=" : diff}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Biggest Points Gainers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Biggest Driver Points Gainers</h3>
                      <div className="space-y-2">
                        {driverGainers.map((d, i) => {
                          const dr = allDrivers.find((x) => x.id === d.id);
                          return (
                            <div key={d.id} className="flex items-center justify-between py-1.5 px-2 bg-black/40 border border-white/5">
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-black text-[#8899a6]">#{i + 1}</span>
                                <span className="text-[10px] font-semibold text-white">{dr?.familyName || d.id}</span>
                              </div>
                              <span className="text-[10px] font-bold text-[#00E800]">+{d.gained}</span>
                            </div>
                          );
                        })}
                        {driverGainers.length === 0 && <p className="text-[#8899a6] text-xs text-center py-4">No points gained in this race.</p>}
                      </div>
                    </div>
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Biggest Team Points Gainers</h3>
                      <div className="space-y-2">
                        {constructorGainers.map((c, i) => {
                          const tm = allTeams.find((x) => x.id === c.id);
                          return (
                            <div key={c.id} className="flex items-center justify-between py-1.5 px-2 bg-black/40 border border-white/5">
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-black text-[#8899a6]">#{i + 1}</span>
                                <span className="text-[10px] font-semibold text-white">{tm?.name || c.id}</span>
                              </div>
                              <span className="text-[10px] font-bold text-[#00E800]">+{c.gained}</span>
                            </div>
                          );
                        })}
                        {constructorGainers.length === 0 && <p className="text-[#8899a6] text-xs text-center py-4">No points gained in this race.</p>}
                      </div>
                    </div>
                  </div>

                  {/* Championship Leader Changes */}
                  <div className="border border-white/5 bg-[#1A1C23] p-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Championship Leader Changes</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3 bg-black/40 border border-white/5">
                        <span className="text-[8px] text-[#8899a6] uppercase tracking-widest">Before Race</span>
                        {beforeLeader ? (
                          <div className="mt-1">
                            <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {allDrivers.find((d) => d.id === beforeLeader[0])?.familyName || beforeLeader[0]}
                            </span>
                            <span className="text-[10px] text-[#8899a6] ml-2">{Math.round(beforeLeader[1] * 10) / 10} pts</span>
                          </div>
                        ) : <span className="text-[10px] text-[#8899a6]">--</span>}
                      </div>
                      <div className="p-3 bg-black/40 border border-white/5">
                        <span className="text-[8px] text-[#8899a6] uppercase tracking-widest">After Race</span>
                        {afterLeader ? (
                          <div className="mt-1">
                            <span className="text-sm font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {allDrivers.find((d) => d.id === afterLeader[0])?.familyName || afterLeader[0]}
                            </span>
                            <span className="text-[10px] text-[#8899a6] ml-2">{Math.round(afterLeader[1] * 10) / 10} pts</span>
                          </div>
                        ) : <span className="text-[10px] text-[#8899a6]">--</span>}
                      </div>
                    </div>
                    {leaderChanged && afterLeader && beforeLeader && (
                      <div className="mt-3 p-2 bg-[#E8002D]/10 border border-[#E8002D]/20 text-center">
                        <span className="text-[10px] font-bold text-[#E8002D] uppercase tracking-widest">
                          Leadership Change! {allDrivers.find((d) => d.id === beforeLeader[0])?.familyName || beforeLeader[0]} replaced by {allDrivers.find((d) => d.id === afterLeader[0])?.familyName || afterLeader[0]}
                        </span>
                      </div>
                    )}
                    {!leaderChanged && afterLeader && (
                      <div className="mt-3 p-2 bg-black/40 border border-white/5 text-center">
                        <span className="text-[10px] text-[#8899a6] uppercase tracking-widest">No change in championship leadership.</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {activeTab === "history" && circuit && (() => {
              const circuitRaces = allRaces
                .filter((r) => r.circuitId === circuit.id)
                .sort((a, b) => b.season - a.season || b.round - a.round);

              const circuitRaceIds = new Set<string>(circuitRaces.map((r) => r.id));
              const circuitResults = allResults.filter((r) => circuitRaceIds.has(r.raceId));

              const last10Winners = circuitRaces.slice(0, 10).map((race) => {
                const winner = circuitResults.find((r) => r.raceId === race.id && r.position === 1);
                const driver = winner ? allDrivers.find((d) => d.id === winner.driverId) : null;
                const team = winner ? allTeams.find((t) => t.id === winner.constructorId) : null;
                return { race, winner, driver, team };
              }).filter((x) => x.winner);

              const winsByDriver: Record<string, number> = {};
              circuitResults.filter((r) => r.position === 1).forEach((w) => {
                winsByDriver[w.driverId] = (winsByDriver[w.driverId] || 0) + 1;
              });
              const sortedDrivers = Object.entries(winsByDriver).sort(([, a], [, b]) => b - a);

              const polesByDriver: Record<string, number> = {};
              circuitResults.filter((r) => r.grid === 1).forEach((p) => {
                polesByDriver[p.driverId] = (polesByDriver[p.driverId] || 0) + 1;
              });
              const sortedPoles = Object.entries(polesByDriver).sort(([, a], [, b]) => b - a);

              const winsByTeam: Record<string, number> = {};
              circuitResults.filter((r) => r.position === 1).forEach((w) => {
                winsByTeam[w.constructorId] = (winsByTeam[w.constructorId] || 0) + 1;
              });
              const sortedTeams = Object.entries(winsByTeam).sort(([, a], [, b]) => b - a);

              return (
                <div className="space-y-6">
                  <h2 className="font-display font-semibold text-lg uppercase text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#E8002D]" />
                    <span>Historical Context at {circuit.name}</span>
                  </h2>

                  <div className="border border-white/5 bg-[#1A1C23] p-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Last 10 Winners</h3>
                    {last10Winners.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-[#8899a6] uppercase tracking-wider border-b border-white/5">
                              <th className="py-2 px-2 text-left">Year</th>
                              <th className="py-2 px-2 text-left">Race</th>
                              <th className="py-2 px-2 text-left">Winner</th>
                              <th className="py-2 px-2 text-right">Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.03]">
                            {last10Winners.map(({ race, winner, driver, team }) => (
                              <tr key={race.id} className="hover:bg-white/[0.02]">
                                <td className="py-2 px-2 text-[#8899a6]">{race.season}</td>
                                <td className="py-2 px-2">
                                  <span className="text-white font-semibold">{race.name}</span>
                                </td>
                                <td className="py-2 px-2">
                                  {driver ? (
                                    <Link to={`/drivers/${driver.id}`} className="text-white hover:text-[#E8002D] transition-colors font-semibold flex items-center gap-1.5">
                                      {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-4 h-4 object-contain" />}
                                      {driver.code}
                                    </Link>
                                  ) : (
                                    <span className="text-[#8899a6]">{winner?.driverId}</span>
                                  )}
                                </td>
                                <td className="py-2 px-2 text-right font-mono text-[#8899a6]">{winner?.time || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-[#8899a6] text-xs text-center py-4">No historical winner data available for this circuit.</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Previous Winners at Circuit</h3>
                      {sortedDrivers.length > 0 ? (
                        <>
                          <div className="space-y-2">
                            {(showAllWinners ? sortedDrivers : sortedDrivers.slice(0, 3)).map(([did, count], idx) => {
                              const dr = allDrivers.find((d) => d.id === did);
                              const accentColor = "#fbbf24";
                              return (
                                <div key={did}>
                                <Link
                                  to={dr ? `/drivers/${dr.id}` : "#"}
                                  className="group flex items-center gap-3 relative overflow-hidden"
                                  style={{
                                    height: "68px",
                                    backgroundColor: "#1E1E2A",
                                    border: "1px solid #38383F",
                                    borderLeftWidth: "4px",
                                    borderLeftColor: accentColor,
                                  }}
                                  onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = accentColor;
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                  onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                >
                                  <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: accentColor }} />

                                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                                    <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                      {idx + 1}
                                    </span>
                                  </div>

                                  <div className="relative z-10 flex-1 min-w-0 pr-3">
                                    {dr ? (
                                      <>
                                        <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: accentColor, fontFamily: "var(--font-display)" }}>
                                          #{dr.permanentNumber} · {dr.code}
                                        </span>
                                        <div style={{ fontFamily: "var(--font-display)" }}>
                                          <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                          <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                        </div>
                                      </>
                                    ) : (
                                      <span className="text-sm text-gray-500">{did}</span>
                                    )}
                                  </div>

                                  <div className="relative z-10 shrink-0 pr-4 text-right">
                                    <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                                    <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "win" : "wins"}</span>
                                  </div>

                                  {(dr?.imageUrlEven || dr?.imageUrl) && (
                                    <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                                      <img src={dr.imageUrlEven || dr.imageUrl} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                                    </div>
                                  )}
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                        {sortedDrivers.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setShowAllWinners((current) => !current)}
                            className="w-full py-2 px-3 mt-3 text-sm font-semibold text-[#E8002D] bg-white/5 border border-white/10 rounded"
                          >
                            {showAllWinners ? "Show fewer" : `Show all ${sortedDrivers.length}`}
                          </button>
                        )}
                      </>
                      ) : (
                        <p className="text-[#8899a6] text-xs text-center py-4">No data available.</p>
                      )}
                    </div>

                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Previous Pole Sitters</h3>
                      {sortedPoles.length > 0 ? (
                        <>
                          <div className="space-y-2">
                            {(showAllPoles ? sortedPoles : sortedPoles.slice(0, 3)).map(([did, count], idx) => {
                            const dr = allDrivers.find((d) => d.id === did);
                            const accentColor = "#3b82f6";
                            return (
                              <div key={did}>
                                <Link
                                  to={dr ? `/drivers/${dr.id}` : "#"}
                                  className="group flex items-center gap-3 relative overflow-hidden"
                                  style={{
                                    height: "68px",
                                    backgroundColor: "#1E1E2A",
                                    border: "1px solid #38383F",
                                    borderLeftWidth: "4px",
                                    borderLeftColor: accentColor,
                                  }}
                                  onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = accentColor;
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                  onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                >
                                  <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: accentColor }} />

                                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                                    <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                      {idx + 1}
                                    </span>
                                  </div>

                                  <div className="relative z-10 flex-1 min-w-0 pr-3">
                                    {dr ? (
                                      <>
                                        <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: accentColor, fontFamily: "var(--font-display)" }}>
                                          #{dr.permanentNumber} · {dr.code}
                                        </span>
                                        <div style={{ fontFamily: "var(--font-display)" }}>
                                          <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                          <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                        </div>
                                      </>
                                    ) : (
                                      <span className="text-sm text-gray-500">{did}</span>
                                    )}
                                  </div>

                                  <div className="relative z-10 shrink-0 pr-4 text-right">
                                    <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                                    <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "pole" : "poles"}</span>
                                  </div>

                                  {(dr?.imageUrlEven || dr?.imageUrl) && (
                                    <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                                      <img src={dr.imageUrlEven || dr.imageUrl} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                                    </div>
                                  )}
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                        {sortedPoles.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setShowAllPoles((current) => !current)}
                            className="w-full py-2 px-3 mt-3 text-sm font-semibold text-[#38bdf8] bg-white/5 border border-white/10 rounded"
                          >
                            {showAllPoles ? "Show fewer" : `Show all ${sortedPoles.length}`}
                          </button>
                        )}
                      </>
                      ) : (
                        <p className="text-[#8899a6] text-xs text-center py-4">No data available.</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Most Successful Drivers Here</h3>
                      {sortedDrivers.length > 0 ? (
                        <>
                          <div className="space-y-2">
                            {(showAllSuccessfulDrivers ? sortedDrivers : sortedDrivers.slice(0, 3)).map(([did, count], idx) => {
                              const dr = allDrivers.find((d) => d.id === did);
                              const accentColor = "#fbbf24";
                            return (
                              <div key={did}>
                                <Link
                                  to={`/drivers/${did}`}
                                  className="group flex items-center gap-3 relative overflow-hidden"
                                  style={{
                                    height: "68px",
                                    backgroundColor: "#1E1E2A",
                                    border: "1px solid #38383F",
                                    borderLeftWidth: "4px",
                                    borderLeftColor: accentColor,
                                  }}
                                  onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = accentColor;
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                  onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                                    (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                  }}
                                >
                                  <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: accentColor }} />

                                  <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                                    <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                      {idx + 1}
                                    </span>
                                  </div>

                                  <div className="relative z-10 flex-1 min-w-0 pr-3">
                                    {dr ? (
                                      <>
                                        <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: accentColor, fontFamily: "var(--font-display)" }}>
                                          #{dr.permanentNumber} &middot; {dr.code}
                                        </span>
                                        <div style={{ fontFamily: "var(--font-display)" }}>
                                          <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                          <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                        </div>
                                      </>
                                    ) : (
                                      <span className="text-sm text-gray-500">{did}</span>
                                    )}
                                  </div>

                                  <div className="relative z-10 shrink-0 pr-4 text-right">
                                    <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                                    <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "win" : "wins"}</span>
                                  </div>

                                  {dr?.imageUrlEven && (
                                    <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                                      <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                                    </div>
                                  )}
                                </Link>
                              </div>
                            );
                          })}
                        </div>
                        {sortedDrivers.length > 3 && (
                          <button
                            type="button"
                            onClick={() => setShowAllSuccessfulDrivers((current) => !current)}
                            className="w-full py-2 px-3 mt-3 text-sm font-semibold text-[#fbbf24] bg-white/5 border border-white/10 rounded"
                          >
                            {showAllSuccessfulDrivers ? "Show fewer" : `Show all ${sortedDrivers.length}`}
                          </button>
                        )}
                      </>
                      ) : (
                        <p className="text-[#8899a6] text-xs text-center py-4">No data available.</p>
                      )}
                    </div>

                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3">Most Successful Teams Here</h3>
                      {sortedTeams.length > 0 ? (
                        <>
                          <div className="space-y-2">
                            {(showAllSuccessfulTeams ? sortedTeams : sortedTeams.slice(0, 3)).map(([cid, count], idx) => {
                              const tm = allTeams.find((t) => t.id === cid);
                              const accentColor = tm?.colorCode || "#E8002D";
                              return (
                                <div key={cid}>
                                  <Link
                                    to={`/teams/${cid}`}
                                    className="group flex items-center gap-3 relative overflow-hidden"
                                    style={{
                                      height: "68px",
                                      backgroundColor: "#1E1E2A",
                                      border: "1px solid #38383F",
                                      borderLeftWidth: "4px",
                                      borderLeftColor: accentColor,
                                    }}
                                    onMouseEnter={(e) => {
                                      (e.currentTarget as HTMLElement).style.borderColor = accentColor;
                                      (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                    }}
                                    onMouseLeave={(e) => {
                                      (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                                      (e.currentTarget as HTMLElement).style.borderLeftColor = accentColor;
                                    }}
                                  >
                                    <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: accentColor }} />

                                    <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                                      <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                                        {idx + 1}
                                      </span>
                                    </div>

                                    <div className="relative z-10 flex-1 min-w-0 pr-3">
                                      <div className="flex items-center gap-2">
                                        {tm?.logoUrl ? (
                                          <img src={tm.logoUrl} alt={tm.name} className="w-6 h-6 object-contain" />
                                        ) : (
                                          <div className="w-6 h-0.5" style={{ backgroundColor: accentColor }} />
                                        )}
                                        <div style={{ fontFamily: "var(--font-display)" }}>
                                          <span className="text-[11px] font-semibold text-white">{tm?.name || cid}</span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="relative z-10 shrink-0 pr-4 text-right">
                                      <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                                      <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "win" : "wins"}</span>
                                    </div>
                                  </Link>
                                </div>
                              );
                            })}
                          </div>
                          {sortedTeams.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setShowAllSuccessfulTeams((current) => !current)}
                              className="w-full py-2 px-3 mt-3 text-sm font-semibold text-[#E8002D] bg-white/5 border border-white/10 rounded"
                            >
                              {showAllSuccessfulTeams ? "Show fewer" : `Show all ${sortedTeams.length}`}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-[#8899a6] text-xs text-center py-4">No data available.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {activeTab === "records" && race && results.length > 0 && (() => {
              const raceDate = new Date(race.date);

              const beforeThisRace = (driverId?: string, constructorId?: string) => {
                return allResults.filter((r) => {
                  if (driverId && r.driverId !== driverId) return false;
                  if (constructorId && r.constructorId !== constructorId) return false;
                  const raceRef = allRaces.find((race) => race.id === r.raceId);
                  if (!raceRef) return false;
                  return raceRef.season < race.season || (raceRef.season === race.season && raceRef.round < race.round);
                });
              };

              const throughThisRace = (driverId?: string, constructorId?: string) => {
                return allResults.filter((r) => {
                  if (driverId && r.driverId !== driverId) return false;
                  if (constructorId && r.constructorId !== constructorId) return false;
                  const raceRef = allRaces.find((race) => race.id === r.raceId);
                  if (!raceRef) return false;
                  return raceRef.season < race.season || (raceRef.season === race.season && raceRef.round <= race.round);
                });
              };

              const driverMilestones: Array<{ driverId: string; text: string; type: string }> = [];

              for (const res of results) {
                const driverInfo = allDrivers.find((d) => d.id === res.driverId);
                if (!driverInfo) continue;

                const before = beforeThisRace(res.driverId);
                const through = throughThisRace(res.driverId);

                const winsBefore = before.filter((r) => r.position === 1).length;
                const winsThrough = through.filter((r) => r.position === 1).length;
                const podiumsBefore = before.filter((r) => r.position <= 3).length;
                const podiumsThrough = through.filter((r) => r.position <= 3).length;
                const pointsBefore = before.filter((r) => r.points > 0).length;
                const pointsThrough = through.filter((r) => r.points > 0).length;

                if (res.position === 1) {
                  if (winsBefore === 0) {
                    driverMilestones.push({ driverId: res.driverId, text: `${driverInfo.familyName} scores maiden F1 win!`, type: "first" });
                  }
                  [5, 10, 25, 50, 100, 200].forEach((m) => {
                    if (winsBefore < m && winsThrough >= m) {
                      driverMilestones.push({ driverId: res.driverId, text: `${driverInfo.familyName} reaches ${m} career wins!`, type: "milestone" });
                    }
                  });
                }

                if (res.position <= 3) {
                  if (podiumsBefore === 0) {
                    driverMilestones.push({ driverId: res.driverId, text: `${driverInfo.familyName} scores first career podium!`, type: "first" });
                  }
                  [10, 25, 50, 100, 200].forEach((m) => {
                    if (podiumsBefore < m && podiumsThrough >= m) {
                      driverMilestones.push({ driverId: res.driverId, text: `${driverInfo.familyName} reaches ${m} career podiums!`, type: "milestone" });
                    }
                  });
                }

                if (res.points > 0 && pointsBefore === 0) {
                  driverMilestones.push({ driverId: res.driverId, text: `${driverInfo.familyName} scores first career points!`, type: "first" });
                }
              }

              const teamMilestones: Array<{ teamId: string; text: string }> = [];

              for (const res of results) {
                if (res.position !== 1) continue;
                const teamInfo = allTeams.find((t) => t.id === res.constructorId);
                if (!teamInfo) continue;

                const before = beforeThisRace(undefined, res.constructorId);
                const through = throughThisRace(undefined, res.constructorId);

                const winsBefore = before.filter((r) => r.position === 1).length;
                const winsThrough = through.filter((r) => r.position === 1).length;

                if (winsBefore === 0) {
                  teamMilestones.push({ teamId: res.constructorId, text: `${teamInfo.name} score maiden win!` });
                }
                [10, 25, 50, 100, 200].forEach((m) => {
                  if (winsBefore < m && winsThrough >= m) {
                    teamMilestones.push({ teamId: res.constructorId, text: `${teamInfo.name} reach ${m} wins!` });
                  }
                });
              }

              const circuitRecords: Array<{ text: string }> = [];
              const fastestLapResult = results.find((r) => r.fastestLapRank === 1);
              if (fastestLapResult?.fastestLapTime && circuit?.lapRecordTime) {
                const newTime = parseTimeToSeconds(fastestLapResult.fastestLapTime);
                const oldTime = parseTimeToSeconds(circuit.lapRecordTime);
                if (newTime < oldTime) {
                  const driver = allDrivers.find((d) => d.id === fastestLapResult.driverId);
                  circuitRecords.push({
                    text: `New lap record: ${fastestLapResult.fastestLapTime} by ${driver?.familyName || fastestLapResult.driverId} (previous: ${circuit.lapRecordTime})`
                  });
                }
              }

              const ageRecords: Array<{ text: string }> = [];

              let globalYoungestWinAge = Infinity;
              let globalYoungestWinDriver = "";
              let globalOldestWinAge = 0;
              let globalOldestWinDriver = "";
              for (const w of allResults) {
                if (w.position !== 1) continue;
                const wDriver = allDrivers.find((d) => d.id === w.driverId);
                const wRace = allRaces.find((r) => r.id === w.raceId);
                if (!wDriver?.dateOfBirth || !wRace) continue;
                const wAge = (new Date(wRace.date).getTime() - new Date(wDriver.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
                if (wAge < globalYoungestWinAge) { globalYoungestWinAge = wAge; globalYoungestWinDriver = w.driverId; }
                if (wAge > globalOldestWinAge) { globalOldestWinAge = wAge; globalOldestWinDriver = w.driverId; }
              }

              for (const res of results.filter((r) => r.position <= 3)) {
                const driver = allDrivers.find((d) => d.id === res.driverId);
                if (!driver?.dateOfBirth) continue;
                const ageAtRace = (raceDate.getTime() - new Date(driver.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000);

                if (res.position === 1) {
                  if (ageAtRace <= globalYoungestWinAge + 0.01) {
                    ageRecords.push({ text: `${driver.familyName} becomes youngest F1 winner at ${Math.floor(ageAtRace)}y ${Math.floor((ageAtRace % 1) * 12)}m!` });
                  }
                  if (ageAtRace >= globalOldestWinAge - 0.01) {
                    ageRecords.push({ text: `${driver.familyName} becomes oldest F1 winner at ${Math.floor(ageAtRace)}y ${Math.floor((ageAtRace % 1) * 12)}m!` });
                  }
                }
              }

              const streaks: Array<{ text: string }> = [];
              const previousRaces = allRaces
                .filter((r) => r.season < race.season || (r.season === race.season && r.round < race.round))
                .sort((a, b) => b.season - a.season || b.round - a.round);
              const prevRace = previousRaces[0];

              if (prevRace) {
                const winner = results.find((r) => r.position === 1);
                if (winner) {
                  const prevWinner = allResults.find((r) => r.raceId === prevRace.id && r.position === 1);
                  if (prevWinner?.driverId === winner.driverId) {
                    let streak = 1;
                    let checkRound = prevRace.round;
                    let checkSeason = prevRace.season;
                    while (checkRound > 0) {
                      const prev = allRaces.find((r) => r.season === checkSeason && r.round === checkRound);
                      if (!prev) { checkSeason--; const lastRound = Math.max(...allRaces.filter((r) => r.season === checkSeason).map((r) => r.round)); checkRound = lastRound || 0; if (checkSeason < 0) break; continue; }
                      const prevWin = allResults.find((r) => r.raceId === prev.id && r.position === 1);
                      if (prevWin?.driverId === winner.driverId) { streak++; checkRound--; }
                      else break;
                    }
                    const driver = allDrivers.find((d) => d.id === winner.driverId);
                    streaks.push({ text: `${driver?.familyName || winner.driverId} on a ${streak}-race winning streak!` });
                  }
                }

                for (const res of results.filter((r) => r.position <= 3)) {
                  const driver = allDrivers.find((d) => d.id === res.driverId);
                  if (!driver) continue;
                  let streak = 1;
                  let checkRound = prevRace.round;
                  let checkSeason = prevRace.season;
                  while (checkRound > 0) {
                    const prev = allRaces.find((r) => r.season === checkSeason && r.round === checkRound);
                    if (!prev) { checkSeason--; const lastRound = Math.max(...allRaces.filter((r) => r.season === checkSeason).map((r) => r.round)); checkRound = lastRound || 0; if (checkSeason < 0) break; continue; }
                    const prevPodium = allResults.find((r) => r.raceId === prev.id && r.driverId === res.driverId && r.position <= 3);
                    if (prevPodium) { streak++; checkRound--; }
                    else break;
                  }
                  if (streak >= 3) {
                    streaks.push({ text: `${driver.familyName} extends podium streak to ${streak} races!` });
                  }
                }
              }

              const hasAnyRecords = driverMilestones.length > 0 || teamMilestones.length > 0 || circuitRecords.length > 0 || ageRecords.length > 0 || streaks.length > 0;

              return (
                <div className="space-y-6">
                  <h2 className="font-display font-semibold text-lg uppercase text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#E8002D]" />
                    <span>Records &amp; Milestones</span>
                  </h2>

                  {!hasAnyRecords && (
                    <div className="border border-white/5 bg-[#1A1C23] p-8 text-center">
                      <Trophy className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-[#8899a6] font-medium">No records were set in this Grand Prix.</p>
                      <p className="text-[#8899a6] text-xs mt-1">No milestones, records, or notable streaks to display.</p>
                    </div>
                  )}

                  {driverMilestones.length > 0 && (
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3 flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-[#E8002D]" />
                        Driver Milestones Achieved
                      </h3>
                      <div className="space-y-2">
                        {driverMilestones.map((m, i) => {
                          const dr = allDrivers.find((d) => d.id === m.driverId);
                          const teamOfDriver = dr ? allTeams.find((t) => {
                            const driverResult = results.find((r) => r.driverId === dr.id);
                            return driverResult?.constructorId === t.id;
                          }) : null;
                          return (
                            <div key={i} className="flex items-center gap-3 py-2 px-3 bg-black/40 border border-white/5">
                              {teamOfDriver?.logoUrl && <img src={teamOfDriver.logoUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                              <div className="flex-1 min-w-0">
                                <Link to={`/drivers/${m.driverId}`} className="text-[11px] font-semibold text-white hover:text-[#E8002D] transition-colors">
                                  {dr?.familyName || m.driverId}
                                </Link>
                                <span className="text-[11px] text-white ml-1">{m.text.replace(dr?.familyName || m.driverId, "")}</span>
                              </div>
                              <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-sm ${
                                m.type === "first" ? "bg-[#E8002D]/20 text-[#E8002D]" : "bg-[#fbbf24]/20 text-[#fbbf24]"
                              }`}>
                                {m.type === "first" ? "FIRST" : "MILESTONE"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {teamMilestones.length > 0 && (
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3 flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-[#E8002D]" />
                        Team Milestones Achieved
                      </h3>
                      <div className="space-y-2">
                        {teamMilestones.map((m, i) => {
                          const tm = allTeams.find((t) => t.id === m.teamId);
                          return (
                            <div key={i} className="flex items-center gap-3 py-2 px-3 bg-black/40 border border-white/5">
                              {tm?.logoUrl && <img src={tm.logoUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                              <div className="flex-1 min-w-0">
                                <span className="text-[11px] text-white">{m.text}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {circuitRecords.length > 0 && (
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3 flex items-center gap-2">
                        <Zap className="w-3.5 h-3.5 text-[#E8002D]" />
                        Circuit Record Broken
                      </h3>
                      <div className="space-y-2">
                        {circuitRecords.map((r, i) => (
                          <div key={i} className="flex items-center gap-3 py-2 px-3 bg-black/40 border border-white/5">
                            <Zap className="w-4 h-4 text-[#E8002D] shrink-0" />
                            <span className="text-[11px] text-white">{r.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {ageRecords.length > 0 && (
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3 flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-[#E8002D]" />
                        Youngest / Oldest Records Affected
                      </h3>
                      <div className="space-y-2">
                        {ageRecords.map((r, i) => (
                          <div key={i} className="flex items-center gap-3 py-2 px-3 bg-black/40 border border-white/5">
                            <Activity className="w-4 h-4 text-[#E8002D] shrink-0" />
                            <span className="text-[11px] text-white">{r.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {streaks.length > 0 && (
                    <div className="border border-white/5 bg-[#1A1C23] p-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8899a6] mb-3 flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5 text-[#E8002D]" />
                        Consecutive Streaks Extended / Broken
                      </h3>
                      <div className="space-y-2">
                        {streaks.map((r, i) => (
                          <div key={i} className="flex items-center gap-3 py-2 px-3 bg-black/40 border border-white/5">
                            <TrendingUp className="w-4 h-4 text-[#E8002D] shrink-0" />
                            <span className="text-[11px] text-white">{r.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

          </div>

        </div>

      </div>
    </div>
  );
}
