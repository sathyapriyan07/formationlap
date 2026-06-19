import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Circuit, Race, RaceResult, Driver } from "../types";
import { Compass, Zap, MapPin, Award, Calendar, RefreshCw, AlertTriangle, ArrowLeft, Trophy, Layers, Flag } from "lucide-react";

export default function CircuitDetail() {
  const { id } = useParams<{ id: string }>();
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordTab, setRecordTab] = useState<"wins" | "podiums" | "poles">("wins");

  useEffect(() => {
    async function loadCircuitData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedCircuit, loadedRaces, loadedResults, loadedDrivers] = await Promise.all([
          db.getCircuit(id),
          db.getRaces(),
          db.getResults(),
          db.getDrivers()
        ]);
        if (loadedCircuit) {
          setCircuit(loadedCircuit);
        }
        const circuitRaces = loadedRaces.filter((r) => r.circuitId === id);
        const circuitRaceIds = circuitRaces.map((r) => r.id);
        setRaces(circuitRaces);
        setResults(loadedResults.filter((r) => circuitRaceIds.includes(r.raceId)));
        setDrivers(loadedDrivers);
      } catch (err) {
        console.error("Error loading circuit details page:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCircuitData();
  }, [id]);

  const driverMap: Map<string, Driver> = new Map(drivers.map((d) => [d.id, d]));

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
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING GPS GEOMETRY...</p>
      </div>
    );
  }

  if (!circuit) {
    return (
      <div className="min-h-screen bg-dark-950 text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 rounded-2xl bg-dark-900 border border-white/5 shadow-2xl">
          <AlertTriangle className="w-12 h-12 text-f1 mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Circuit Not Found</h1>
          <p className="text-gray-400 text-sm mb-6">The requested track parameters can't be matched with stored database records.</p>
          <Link to="/circuits" className="bg-f1 text-white text-xs font-bold px-6 py-3 rounded-xl uppercase">
            Return to Circuit List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div id="circuit-detail-view" className="bg-dark-950 min-h-screen text-white pt-20 pb-20">
      
      {/* Cover Header */}
      <div className="relative w-full h-[35vh] md:h-[48vh] overflow-hidden bg-dark-950 flex items-end">
        <img
          src={circuit.imageUrl}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.22] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/45 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-dark-950 to-transparent z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <Link to="/circuits" className="inline-flex items-center space-x-1 text-[10px] font-mono text-gray-400 hover:text-white mb-2.5 uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Circuit List</span>
            </Link>
            <h1 className="font-display text-2xl md:text-5xl font-black text-white leading-none tracking-tight uppercase">
              {circuit.name}
            </h1>
            <p className="text-xs font-mono tracking-widest text-f1 uppercase mt-3 flex items-center gap-1.5 font-semibold">
              <MapPin className="w-4 h-4 text-f1" />
              <span>{circuit.locality}, {circuit.country}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Specs / SVGs */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Core Specifications parameters details */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-xs uppercase text-gray-400 tracking-wider mb-5 pb-2 border-b border-white/5">
              Technical Class specifications
            </h3>

            <div className="grid grid-cols-2 gap-4 text-center font-mono">
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Compass className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Circuit Length</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.lengthKm} KM</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Zap className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Official Corners</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.turns} Turns</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/5 font-mono text-xs text-gray-400">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none font-bold block mb-2">Speed Lap Record</span>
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
                <p className="text-gray-500 text-[10px] py-2">No fastest lap data recorded for this circuit.</p>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Narrative Biography & Host races */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* History Narrative and Biography */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit History & Heritage
            </h3>
            <p className="text-sm font-light text-gray-300 leading-relaxed tracking-wider">
              {circuit.biography}
            </p>
          </div>

          {/* Circuit Records */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit Records
            </h3>

            {/* Tab switcher */}
            <div className="flex space-x-1 mb-5 bg-black/30 rounded-xl p-1">
              <button
                onClick={() => setRecordTab("wins")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  recordTab === "wins" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Most Wins</span>
              </button>
              <button
                onClick={() => setRecordTab("podiums")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  recordTab === "podiums" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Most Podiums</span>
              </button>
              <button
                onClick={() => setRecordTab("poles")}
                className={`flex-1 py-2 px-3 rounded-lg text-[10px] font-mono uppercase font-bold tracking-wider flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  recordTab === "poles" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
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
                  <div className="space-y-1.5">
                    {topWinners.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && (
                              <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />
                            )}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && (
                                <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>
                              )}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-yellow-500">{count} <span className="text-[9px] font-mono text-gray-400 font-normal">{count === 1 ? "win" : "wins"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No win records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Podiums */}
            {recordTab === "podiums" && (
              <div>
                {topPodiums.length > 0 ? (
                  <div className="space-y-1.5">
                    {topPodiums.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && (
                              <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />
                            )}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && (
                                <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>
                              )}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-white">{count} <span className="text-[9px] font-mono text-gray-400 font-normal">{count === 1 ? "podium" : "podiums"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No podium records logged for this circuit.</p>
                )}
              </div>
            )}

            {/* Poles */}
            {recordTab === "poles" && (
              <div>
                {topPoles.length > 0 ? (
                  <div className="space-y-1.5">
                    {topPoles.slice(0, 10).map(([driverId, count], idx) => {
                      const dr = driverMap.get(driverId);
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="font-mono text-[10px] font-bold text-gray-500 w-5 text-right">{idx + 1}.</span>
                            {dr && (
                              <img src={dr.imageUrl} alt={dr.familyName} className="w-7 h-7 rounded-md object-cover border border-white/5" />
                            )}
                            <div>
                              <span className="font-display font-bold text-xs text-white">
                                {dr ? `${dr.givenName} ${dr.familyName}` : driverId}
                              </span>
                              {dr && (
                                <span className="text-[9px] text-gray-500 font-mono ml-2">{dr.nationality}</span>
                              )}
                            </div>
                          </div>
                          <span className="font-display font-black text-sm text-purple-400">{count} <span className="text-[9px] font-mono text-gray-400 font-normal">{count === 1 ? "pole" : "poles"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-xs font-mono text-center py-6">No pole records logged for this circuit.</p>
                )}
              </div>
            )}
          </div>

          {/* Schedule hosted results */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Grands Prix Hosted
            </h3>

            {races.length > 0 ? (
              <div className="space-y-3 font-mono text-xs">
                {races.map((rc) => {
                  const isCompleted = rc.status === "completed";

                  return (
                    <Link
                      key={rc.id}
                      to={`/races/${rc.id}`}
                      className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-left"
                    >
                      <div>
                        <span className="text-[9px] text-f1 font-bold uppercase tracking-widest">ROUND {rc.round}</span>
                        <h4 className="font-display font-semibold text-sm text-white mt-0.5">{rc.name}</h4>
                        <p className="text-[10px] text-gray-500 mt-1">{new Date(rc.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                      </div>

                      <span className={`text-[10px] uppercase px-2.5 py-1 rounded font-bold ${
                        isCompleted ? "bg-zinc-850 text-gray-400 border border-white/5" : "bg-f1 text-white border border-f1/20 animate-pulse"
                      }`}>
                        {rc.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-xs font-mono">No actively scheduled races mapped to this track venue.</p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
