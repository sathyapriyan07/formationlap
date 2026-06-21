import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Circuit, Race, RaceResult, Driver, Constructor } from "../types";
import { Compass, Zap, MapPin, Award, Calendar, RefreshCw, AlertTriangle, ArrowLeft, Trophy, Layers, Flag } from "lucide-react";

export default function CircuitDetail() {
  const { id } = useParams<{ id: string }>();
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordTab, setRecordTab] = useState<"wins" | "podiums" | "poles">("wins");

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14181C] flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs text-[#8899a6] uppercase tracking-widest">Loading GPS geometry...</p>
      </div>
    );
  }

  if (!circuit) {
    return (
      <div className="min-h-screen bg-[#14181C] text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 border border-white/5 bg-[#1A1C23]">
          <AlertTriangle className="w-12 h-12 text-[#E8002D] mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Circuit Not Found</h1>
          <p className="text-[#8899a6] text-sm mb-6">The requested track parameters can't be matched with stored database records.</p>
          <Link to="/circuits" className="bg-[#E8002D] text-white text-xs font-bold px-6 py-3 rounded-sm uppercase">
            Return to Circuit List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div id="circuit-detail-view" className="bg-[#14181C] min-h-screen text-white pt-20 pb-20">
      
      {/* Cover Header */}
      <div className="relative w-full h-[35vh] md:h-[48vh] overflow-hidden bg-[#14181C] flex items-end">
        <img
          src={circuit.imageUrl}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.22] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14181C] via-[#14181C]/45 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#14181C] to-transparent z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <Link to="/circuits" className="inline-flex items-center space-x-1 text-[10px] text-[#8899a6] hover:text-white mb-2.5 uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Circuit List</span>
            </Link>
            <h1 className="font-display text-2xl md:text-5xl font-black text-white leading-none tracking-tight uppercase">
              {circuit.name}
            </h1>
            <p className="text-xs tracking-widest text-[#E8002D] uppercase mt-3 flex items-center gap-1.5 font-semibold">
              <MapPin className="w-4 h-4 text-[#E8002D]" />
              <span>{circuit.locality}, {circuit.country}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Specs / SVGs */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Core Specifications parameters details */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-xs uppercase text-[#8899a6] tracking-wider mb-5 pb-2 border-b border-white/5">
              Technical Class specifications
            </h3>

            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <Compass className="w-5 h-5 text-[#E8002D] mb-1" />
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Circuit Length</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.lengthKm} KM</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <Zap className="w-5 h-5 text-[#E8002D] mb-1" />
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Official Corners</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.turns} Turns</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-center mt-4">
              <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <Calendar className="w-5 h-5 text-[#E8002D] mb-1" />
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">First GP</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{firstRaceYear || "—"}</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 flex flex-col justify-center items-center">
                <Flag className="w-5 h-5 text-[#E8002D] mb-1" />
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none">Latest GP</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{lastRaceYear || "—"}</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/5 text-xs text-[#8899a6]">
              <span className="text-[9px] text-[#8899a6] uppercase tracking-widest leading-none font-bold block mb-2">Speed Lap Record</span>
              {fastestLap ? (
                <>
                  <div className="flex justify-between py-1">
                    <span>Record Time:</span>
                    <span className="text-white font-bold">{fastestLap.time}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Set By:</span>
                    <span className="text-white font-semibold">{driverMap.get(fastestLap.driverId)?.givenName} {driverMap.get(fastestLap.driverId)?.familyName || fastestLap.driverId}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Set Year:</span>
                    <span className="text-white font-semibold">{fastestLap.year}</span>
                  </div>
                </>
              ) : (
                <p className="text-[#8899a6] text-[10px] py-2">No fastest lap data recorded for this circuit.</p>
              )}
            </div>
          </div>

          {/* Most Successful Driver */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-xs uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Most Successful Driver
            </h3>
            {topWinners.length > 0 ? (() => {
              const [driverId, wins] = topWinners[0];
              const dr = driverMap.get(driverId);
              const accentColor = "#fbbf24";
              return (
                <Link
                  to={`/drivers/${driverId}`}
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
                    <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>1</span>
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
                      <span className="text-sm text-gray-500">{driverId}</span>
                    )}
                  </div>

                  <div className="relative z-10 shrink-0 pr-4 text-right">
                    <span className="font-display font-black text-sm" style={{ color: accentColor }}>{wins}</span>
                    <span className="text-[9px] text-[#8899a6] ml-1">{wins === 1 ? "win" : "wins"}</span>
                  </div>

                  {dr?.imageUrlEven && (
                    <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                      <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                    </div>
                  )}
                </Link>
              );
            })() : (
              <p className="text-xs text-[#8899a6]">No winners recorded.</p>
            )}
          </div>

          {/* Most Successful Team */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-xs uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Most Successful Team
            </h3>
            {topTeamWins.length > 0 ? (() => {
              const [constructorId, wins] = topTeamWins[0];
              const cons = constructorMap.get(constructorId);
              return (
                <Link to={`/teams/${constructorId}`} className="flex items-center gap-3 group">
                  {cons?.logoUrl ? (
                    <img src={cons.logoUrl} alt={cons.name} className="w-8 h-8 object-contain shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: cons?.colorCode || "#E8002D" }} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-black text-white group-hover:text-[#E8002D] transition-colors uppercase" style={{ fontFamily: "var(--font-display)" }}>
                      {cons?.name || constructorId}
                    </div>
                    <span className="text-xs text-[#8899a6]">{wins} win{wins !== 1 ? "s" : ""}</span>
                  </div>
                </Link>
              );
            })() : (
              <p className="text-xs text-[#8899a6]">No winners recorded.</p>
            )}
          </div>

          {/* Repeat Winners */}
          <div className="p-5 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-xs uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Repeat Winners
            </h3>
            {repeatWinners.length > 0 ? (
              <div className="space-y-2">
                {repeatWinners.map(([driverId, count], idx) => {
                  const dr = driverMap.get(driverId);
                  const accentColor = "#fbbf24";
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
                          <span className="text-sm text-gray-500">{driverId}</span>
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
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#8899a6]">No repeat winners.</p>
            )}
          </div>

        </div>

        {/* Right Column: Narrative Biography & Host races */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* History Narrative and Biography */}
          <div className="p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit History & Heritage
            </h3>
            <p className="text-sm font-light text-gray-300 leading-relaxed tracking-wider">
              {circuit.biography}
            </p>
          </div>

          {/* Circuit Records */}
          <div className="p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Records
            </h3>

            {/* Tab switcher - flat underline */}
            <div className="flex border-b border-white/10 mb-5">
              <button
                onClick={() => setRecordTab("wins")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "wins" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Most Wins</span>
              </button>
              <button
                onClick={() => setRecordTab("podiums")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "podiums" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Most Podiums</span>
              </button>
              <button
                onClick={() => setRecordTab("poles")}
                className={`py-2 px-3 text-[10px] uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer border-b-2 ${
                  recordTab === "poles" ? "text-[#E8002D] border-[#E8002D]" : "text-[#8899a6] border-transparent hover:text-white"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Most Poles</span>
              </button>
            </div>

            {/* Wins */}
            {recordTab === "wins" && (
              <div>
                {topWinners.length > 0 ? (
                  <div className="space-y-2">
                    {topWinners.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      const accentColor = "#fbbf24";
                      return (
                        <div
                          key={driverId}
                        >
                          <Link
                            to={`/drivers/${driverId}`}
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
                                <span className="text-sm text-gray-500">{driverId}</span>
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
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No win records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {recordTab === "podiums" && (
              <div>
                {topPodiums.length > 0 ? (
                  <div className="space-y-2">
                    {topPodiums.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      const accentColor = "#8899a6";
                      return (
                        <div
                          key={driverId}
                        >
                          <Link
                            to={`/drivers/${driverId}`}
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
                                <span className="text-sm text-gray-500">{driverId}</span>
                              )}
                            </div>

                            <div className="relative z-10 shrink-0 pr-4 text-right">
                              <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                              <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "podium" : "podiums"}</span>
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
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No podium records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {recordTab === "poles" && (
              <div>
                {topPoles.length > 0 ? (
                  <div className="space-y-2">
                    {topPoles.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      const accentColor = "#E8002D";
                      return (
                        <div
                          key={driverId}
                        >
                          <Link
                            to={`/drivers/${driverId}`}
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
                                <span className="text-sm text-gray-500">{driverId}</span>
                              )}
                            </div>

                            <div className="relative z-10 shrink-0 pr-4 text-right">
                              <span className="font-display font-black text-sm" style={{ color: accentColor }}>{count}</span>
                              <span className="text-[9px] text-[#8899a6] ml-1">{count === 1 ? "pole" : "poles"}</span>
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
                ) : (
                  <p className="text-[#8899a6] text-xs text-center py-6">No pole records logged for this circuit.</p>
                )}
              </div>
            )}
          </div>

          {/* Grands Prix Hosted */}
          <div className="p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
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
                        <span className="text-[9px] text-[#E8002D] font-bold uppercase tracking-widest">ROUND {rc.round}</span>
                        <h4 className="font-display font-semibold text-sm text-white mt-0.5 group-hover:text-[#E8002D] transition-colors">{rc.name}</h4>
                        <p className="text-[10px] text-[#8899a6] mt-1">{new Date(rc.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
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
                        isCompleted ? "bg-[#1A1C23] text-[#8899a6] border-white/5" : "bg-[#E8002D] text-white border-[#E8002D]/20 animate-pulse"
                      }`}>
                        {rc.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-[#8899a6] text-xs">No actively scheduled races mapped to this track venue.</p>
            )}
          </div>

          {/* Circuit Winners Timeline */}
          <div className="p-6 border border-white/5 bg-[#1A1C23]">
            <h3 className="font-display font-medium text-sm uppercase text-[#8899a6] tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Winners Timeline
            </h3>
            {winnersTimeline.length > 0 ? (
              <div className="space-y-1 text-xs">
                {winnersTimeline.map(({ race, winner }) => {
                  const dr = driverMap.get(winner!.driverId);
                  const cons = constructorMap.get(winner!.constructorId);
                  return (
                    <Link
                      key={winner!.id}
                      to={`/races/${race.id}`}
                      className="flex items-center gap-3 p-2.5 bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all group"
                    >
                      <span className="text-[10px] font-black text-[#8899a6] w-8 shrink-0">{race.season}</span>
                      <span className="flex-1 min-w-0 text-white font-medium group-hover:text-[#E8002D] transition-colors truncate">{race.name}</span>
                      <span className="text-white font-semibold truncate">{dr?.givenName} {dr?.familyName || winner!.driverId}</span>
                      {cons?.logoUrl && (
                        <img src={cons.logoUrl} alt={cons.name} className="w-4 h-4 object-contain shrink-0 opacity-60" />
                      )}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#8899a6]">No completed races with winners recorded.</p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
