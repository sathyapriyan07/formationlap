import { useEffect, useState, useMemo, type ComponentType } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import {
  Race, Circuit, RaceResult, Driver, Constructor,
  OpenF1Session, OpenF1Stint, OpenF1Weather, OpenF1Lap, OpenF1TeamRadio
} from "../types";
import {
  ArrowLeft, Calendar, Clock, MapPin, Award, Wrench,
  CloudSun, Sun, Radio, GripVertical, List, CircleDot, AlertTriangle
} from "lucide-react";
import StartingGridContainer from "../components/StartingGridContainer";
import WeatherWidget from "../components/WeatherWidget";
import TireCompoundBadge from "../components/TireCompoundBadge";

function getSessionOrderIndex(session: OpenF1Session): number {
  const name = session.session_name?.toLowerCase() || "";
  const type = session.session_type?.toLowerCase() || "";
  if (name.includes("fp1") || name.includes("practice 1") || type === "practice" && name.includes("1")) return 0;
  if (name.includes("fp2") || name.includes("practice 2") || type === "practice" && name.includes("2")) return 1;
  if (name.includes("fp3") || name.includes("practice 3") || type === "practice" && name.includes("3")) return 2;
  if (name.includes("sprint")) return 3;
  if (name.includes("qualifying") || name.includes("qualify")) return 4;
  if (name.includes("race")) return 5;
  return 6;
}

const SESSION_LABELS: Record<number, string> = {
  0: "FP1", 1: "FP2", 2: "FP3", 3: "Sprint", 4: "Qualifying", 5: "Race"
};

export default function RaceWeekendHub() {
  const { id } = useParams<{ id: string }>();
  const [race, setRace] = useState<Race | null>(null);
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [allTeams, setAllTeams] = useState<Constructor[]>([]);
  const [sessions, setSessions] = useState<OpenF1Session[]>([]);
  const [stintsBySession, setStintsBySession] = useState<Record<number, OpenF1Stint[]>>({});
  const [weatherBySession, setWeatherBySession] = useState<Record<number, OpenF1Weather[]>>({});
  const [lapsBySession, setLapsBySession] = useState<Record<number, OpenF1Lap[]>>({});
  const [radioBySession, setRadioBySession] = useState<Record<number, OpenF1TeamRadio[]>>({});
  const [driverNumberToId, setDriverNumberToId] = useState<Map<number, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "schedule" | "weather" | "grid" | "results" | "radio" | "tyres"
  >("overview");

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedRace, loadedResults, loadedDrivers, loadedTeams, loadedCircuits] = await Promise.all([
          db.getRace(id),
          db.getRaceResults(id),
          db.getDrivers(),
          db.getConstructors(),
          db.getCircuits(),
        ]);

        if (!loadedRace) { setLoading(false); return; }
        setRace(loadedRace);
        setResults(loadedResults);
        setAllDrivers(loadedDrivers);
        setAllTeams(loadedTeams);

        const foundCircuit = loadedCircuits.find((c) => c.id === loadedRace.circuitId);
        if (foundCircuit) setCircuit(foundCircuit);

        const loadedSessions = await db.getOpenF1Sessions(id);
        setSessions(loadedSessions);

        const stintsAcc: Record<number, OpenF1Stint[]> = {};
        const weatherAcc: Record<number, OpenF1Weather[]> = {};
        const lapsAcc: Record<number, OpenF1Lap[]> = {};
        const radioAcc: Record<number, OpenF1TeamRadio[]> = {};
        const driverNumMap = new Map<number, string>();

        if (loadedSessions.length > 0) {
          await Promise.all(loadedSessions.map(async (session) => {
            const [stints, weather, laps, radio] = await Promise.all([
              db.getOpenF1Stints(session.session_key),
              db.getOpenF1Weather(session.session_key),
              db.getOpenF1Laps(session.session_key),
              db.getOpenF1TeamRadio(session.session_key),
            ]);
            stintsAcc[session.session_key] = stints;
            weatherAcc[session.session_key] = weather;
            lapsAcc[session.session_key] = laps;
            radioAcc[session.session_key] = radio;

            for (const s of stints) {
              if (s.driver_id && !driverNumMap.has(s.driver_number)) {
                driverNumMap.set(s.driver_number, s.driver_id);
              }
            }
            for (const l of laps) {
              if (l.driver_id && !driverNumMap.has(l.driver_number)) {
                driverNumMap.set(l.driver_number, l.driver_id);
              }
            }
            for (const r of radio) {
              if (r.driver_id && !driverNumMap.has(r.driver_number)) {
                driverNumMap.set(r.driver_number, r.driver_id);
              }
            }
          }));
        }

        setStintsBySession(stintsAcc);
        setWeatherBySession(weatherAcc);
        setLapsBySession(lapsAcc);
        setRadioBySession(radioAcc);
        setDriverNumberToId(driverNumMap);
      } catch (err) {
        console.error("Error loading race weekend hub:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const getDriverByNumber = useMemo(() => {
    return (driverNumber: number): Driver | undefined => {
      const driverId = driverNumberToId.get(driverNumber);
      if (driverId) {
        const found = allDrivers.find((d) => d.id === driverId);
        if (found) return found;
      }
      return allDrivers.find((d) => parseInt(d.permanentNumber, 10) === driverNumber);
    };
  }, [driverNumberToId, allDrivers]);

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => getSessionOrderIndex(a) - getSessionOrderIndex(b));
  }, [sessions]);

  const raceSession = sessions.find(
    (s) => s.session_name?.toLowerCase() === "race" || s.session_type?.toLowerCase() === "race"
  );

  const raceSessionStints = raceSession ? stintsBySession[raceSession.session_key] || [] : [];

  const finalCompoundByNumber = useMemo(() => {
    const map = new Map<number, string>();
    for (const stint of raceSessionStints) {
      map.set(stint.driver_number, stint.compound);
    }
    return map;
  }, [raceSessionStints]);

  const getFinalCompound = (result: RaceResult): string | undefined => {
    const driver = allDrivers.find((d) => d.id === result.driverId);
    if (!driver) return undefined;
    const num = parseInt(driver.permanentNumber, 10);
    if (isNaN(num)) return undefined;
    return finalCompoundByNumber.get(num);
  };

  const getDriverStints = (result: RaceResult): OpenF1Stint[] => {
    const driver = allDrivers.find((d) => d.id === result.driverId);
    const driverNum = parseInt(driver?.permanentNumber || "", 10);
    return raceSessionStints.filter((s) => {
      if (s.driver_id && s.driver_id === result.driverId) return true;
      if (!isNaN(driverNum) && s.driver_number === driverNum) return true;
      return false;
    }).sort((a, b) => a.stint_number - b.stint_number);
  };

  const allRadioMessages = useMemo(() => {
    const messages: (OpenF1TeamRadio & { sessionName?: string })[] = [];
    for (const session of sessions) {
      const radio = radioBySession[session.session_key] || [];
      for (const msg of radio) {
        messages.push({ ...msg, sessionName: session.session_name });
      }
    }
    return messages;
  }, [sessions, radioBySession]);

  const radioByDriver = useMemo(() => {
    const groups = new Map<string, OpenF1TeamRadio[]>();
    for (const msg of allRadioMessages) {
      const driverId = msg.driver_id || getDriverByNumber(msg.driver_number)?.id || `#${msg.driver_number}`;
      if (!groups.has(driverId)) groups.set(driverId, []);
      groups.get(driverId)!.push(msg);
    }
    for (const [, msgs] of groups) {
      msgs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    return groups;
  }, [allRadioMessages, getDriverByNumber]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14181C] flex flex-col items-center justify-center space-y-4">
        <svg className="w-8 h-8 text-[#E8002D] animate-spin" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <p className="text-xs text-[#8899a6] uppercase tracking-widest">Loading weekend hub...</p>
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
  const weekendRange = `${raceDateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(new Date(race.date).getTime() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { day: "numeric", year: "numeric" })}`;

  const top3Results = [2, 1, 3]
    .map((pos) => results.find((res) => res.position === pos))
    .filter((res): res is RaceResult => Boolean(res));

  const raceWeather = raceSession ? weatherBySession[raceSession.session_key] || [] : [];

  const tabs: { key: typeof activeTab; icon: ComponentType<{ className?: string }>; label: string }[] = [
    { key: "overview", icon: Award, label: "Overview" },
    { key: "schedule", icon: Clock, label: "Schedule" },
    { key: "weather", icon: CloudSun, label: "Weather" },
    { key: "grid", icon: GripVertical, label: "Grid" },
    { key: "results", icon: List, label: "Results" },
    { key: "radio", icon: Radio, label: "Radio" },
    { key: "tyres", icon: CircleDot, label: "Tyres" },
  ];

  return (
    <div className="bg-[#14181C] min-h-screen text-white pt-20 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <Link
          to={`/races/${id}`}
          className="inline-flex items-center space-x-2 text-xs text-[#8899a6] hover:text-white mb-6 uppercase tracking-wider group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Grand Prix</span>
        </Link>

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
              <span className={`text-[10px] font-bold uppercase tracking-wider mt-2 inline-block ${
                race.status === "completed" ? "text-green-400" : "text-[#E8002D]"
              }`}>
                {race.status === "completed" ? "Completed" : "Upcoming"}
              </span>
            </div>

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
                  <span className="text-[10px] text-[#8899a6] uppercase tracking-widest">Lap Record</span>
                  <p className="text-xs font-black text-[#E8002D] mt-1">{circuit.lapRecordTime}</p>
                  <p className="text-[10px] text-[#8899a6] mt-0.5">{circuit.lapRecordHolder}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="grid grid-cols-7 border border-white/5 mb-8 min-w-[560px]">
            {tabs.map(({ key, icon: Icon, label }) => (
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
        </div>

        {activeTab === "overview" && (
          <div>
            {circuit && (
              <div className="border border-white/5 bg-[#1A1C23] p-5 mb-6">
                <div className="relative h-44 overflow-hidden bg-black/50 mb-4">
                  <img src={circuit.imageUrl} alt={circuit.name} className="w-full h-full object-cover grayscale brightness-50" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1C23] via-[#1A1C23]/40 to-transparent" />
                  <div className="absolute bottom-3 left-3 flex items-center space-x-1.5 text-[10px] uppercase text-white/90 bg-black/60 px-2.5 py-1">
                    <MapPin className="w-3.5 h-3.5 text-[#E8002D]" />
                    <span>{circuit.country}</span>
                  </div>
                </div>
                <h3 className="font-display font-semibold text-base text-white mb-2">{circuit.name}</h3>
                <p className="text-[#8899a6] text-xs font-light tracking-wide leading-relaxed mb-4">{circuit.biography}</p>
                <div className="space-y-2 border-t border-white/5 pt-4 text-xs text-[#8899a6]">
                  <div className="flex justify-between py-1">
                    <span>Location</span>
                    <span className="font-semibold text-white">{circuit.locality}, {circuit.country}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Length</span>
                    <span className="font-semibold text-white">{circuit.lengthKm} km</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Turns</span>
                    <span className="font-semibold text-white">{circuit.turns}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Lap Record</span>
                    <span className="font-semibold text-white">{circuit.lapRecordTime} ({circuit.lapRecordHolder})</span>
                  </div>
                </div>
              </div>
            )}

            {raceWeather.length > 0 && (
              <div className="mb-6">
                <WeatherWidget data={raceWeather} title="Race Weather" />
              </div>
            )}

            {top3Results.length === 3 && (
              <div className="border border-white/5 bg-[#1A1C23] p-5">
                <h3 className="font-display font-semibold text-base uppercase text-white mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#E8002D]" />
                  <span>Top 3</span>
                </h3>
                <div className="grid grid-cols-3 gap-2 max-w-xl mx-auto">
                  {top3Results.map((res) => {
                    const driver = allDrivers.find((d) => d.id === res.driverId);
                    const team = allTeams.find((c) => c.id === res.constructorId);
                    const teamColor = team?.colorCode || "#E8002D";
                    const rankLabel = res.position === 1 ? "1ST" : res.position === 2 ? "2ND" : "3RD";
                    return (
                      <Link
                        key={res.id}
                        to={driver ? `/drivers/${driver.id}` : "#"}
                        className={`group relative block overflow-hidden border border-white/10 bg-[#111820] ${
                          res.position === 1 ? "min-h-[220px]" : "min-h-[190px] mt-5"
                        }`}
                      >
                        <div className="absolute inset-0 opacity-70" style={{ background: `linear-gradient(150deg, ${teamColor} 0%, rgba(14,18,21,0.4) 48%, #0E1215 100%)` }} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                        {driver?.imageUrl ? (
                          <img src={driver.imageUrl} alt={driver.familyName} className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105" />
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
              {race.schedule?.fp1 && (
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                  <div>
                    <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Friday Session 1</span>
                    <h4 className="text-sm font-semibold text-white mt-1">Free Practice 1 (FP1)</h4>
                  </div>
                  <span className="text-[#8899a6] text-xs">
                    {new Date(race.schedule.fp1).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              )}

              {race.schedule?.fp2 && (
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                  <div>
                    <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Friday Session 2</span>
                    <h4 className="text-sm font-semibold text-white mt-1">Free Practice 2 (FP2)</h4>
                  </div>
                  <span className="text-[#8899a6] text-xs">
                    {new Date(race.schedule.fp2).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              )}

              {race.schedule?.fp3 && (
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                  <div>
                    <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday Morning</span>
                    <h4 className="text-sm font-semibold text-white mt-1">Free Practice 3 (FP3)</h4>
                  </div>
                  <span className="text-[#8899a6] text-xs">
                    {new Date(race.schedule.fp3).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              )}

              {race.schedule?.sprint && (
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                  <div>
                    <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday</span>
                    <h4 className="text-sm font-semibold text-white mt-1">Sprint</h4>
                  </div>
                  <span className="text-[#8899a6] text-xs">
                    {new Date(race.schedule.sprint).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              )}

              {race.schedule?.qualifying && (
                <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/35">
                  <div>
                    <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-bold">Saturday Afternoon</span>
                    <h4 className="text-sm font-semibold text-white mt-1">Official GP Qualifying Session</h4>
                  </div>
                  <span className="text-[#8899a6] text-xs font-bold text-[#E8002D]">
                    {new Date(race.schedule.qualifying).toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between p-4 border border-[#E8002D]/20 bg-[#E8002D]/5">
                <div>
                  <span className="text-[10px] text-[#E8002D] uppercase tracking-wider font-black">Main Grand Prix Event</span>
                  <h4 className="text-sm font-extrabold text-white mt-1">Official F1 GP Race Run</h4>
                </div>
                <span className="text-white text-xs font-black">
                  {new Date(race.date + "T" + race.time).toLocaleString("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short" })}
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "weather" && (
          <div className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
              <CloudSun className="w-5 h-5 text-[#E8002D]" />
              <span>Session Weather</span>
            </h2>
            {sortedSessions.length === 0 ? (
              <div className="text-center py-14">
                <Sun className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-[#8899a6] font-medium">No weather data imported</p>
                <p className="text-[#8899a6] text-xs mt-1">Weather data is available after importing OpenF1 sessions.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedSessions.map((session) => {
                  const weather = weatherBySession[session.session_key] || [];
                  const sessionLabel = session.session_name || SESSION_LABELS[getSessionOrderIndex(session)] || "Session";
                  return (
                    <div key={session.session_key} className="border border-white/5 bg-black/35">
                      <div className="px-4 pt-4 pb-0">
                        <h3 className="text-[11px] font-black uppercase tracking-widest text-[#E8002D]" style={{ fontFamily: "var(--font-display)" }}>
                          {sessionLabel}
                        </h3>
                      </div>
                      {weather.length > 0 ? (
                        <WeatherWidget data={weather} />
                      ) : (
                        <div className="p-4">
                          <p className="text-xs text-[#8899a6]">No weather data imported</p>
                        </div>
                      )}
                    </div>
                  );
                })}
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

        {activeTab === "results" && (
          <div className="border border-white/5 bg-[#1A1C23] p-4 md:p-6">
            <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
              <List className="w-5 h-5 text-[#E8002D]" />
              <span>Race Results</span>
            </h2>
            {results.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-[#8899a6] uppercase tracking-wider">
                      <th className="py-3 px-2 text-center w-10">Pos</th>
                      <th className="py-3 px-3">Driver</th>
                      <th className="py-3 px-3">Team</th>
                      <th className="py-3 px-2 text-center">Time / Status</th>
                      <th className="py-3 px-2 text-center">Tyres</th>
                      <th className="py-3 px-2 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {results
                      .filter((r) => r.position < 999)
                      .sort((a, b) => a.position - b.position)
                      .map((res) => {
                        const driver = allDrivers.find((d) => d.id === res.driverId);
                        const team = allTeams.find((c) => c.id === res.constructorId);
                        const teamColor = team?.colorCode || "#E8002D";
                        const compound = getFinalCompound(res);
                        const posChange = res.grid > 0 ? res.grid - res.position : null;
                        return (
                          <tr key={res.id} className="hover:bg-white/[0.02] transition-colors group" style={{ borderLeft: `3px solid ${teamColor}` }}>
                            <td className="py-4 px-2 text-center font-bold">
                              <span className={res.position <= 3 ? "text-[#E8002D]" : "text-white"}>
                                {res.position}
                              </span>
                            </td>
                            <td className="py-4 px-3 font-display">
                              {driver ? (
                                <Link to={`/drivers/${driver.id}`} className="text-white hover:text-[#E8002D] transition-colors font-semibold">
                                  {driver.givenName} <span className="font-bold uppercase">{driver.familyName}</span>
                                </Link>
                              ) : (
                                <span className="text-[#8899a6]">{res.driverId}</span>
                              )}
                              {posChange !== null && (
                                <span className={`ml-2 text-[10px] font-mono ${
                                  posChange > 0 ? "text-green-400" : posChange < 0 ? "text-red-400" : "text-gray-500"
                                }`}>
                                  {posChange > 0 ? `▲${posChange}` : posChange < 0 ? `▼${Math.abs(posChange)}` : "="}
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-3">
                              {team ? (
                                <div className="flex items-center gap-2">
                                  {team.logoUrl && <img src={team.logoUrl} alt={team.name} className="w-5 h-5 object-contain" />}
                                  <span className="text-gray-300">{team.name}</span>
                                </div>
                              ) : (
                                <span className="text-[#8899a6]">-</span>
                              )}
                            </td>
                            <td className="py-4 px-2 text-center text-[#8899a6] font-mono">
                              {res.time || res.status || "-"}
                            </td>
                            <td className="py-4 px-2 text-center">
                              {compound ? (
                                <TireCompoundBadge compound={compound} size="sm" />
                              ) : (
                                <span className="text-[#8899a6]">-</span>
                              )}
                            </td>
                            <td className="py-4 px-2 text-right font-bold">
                              <span className={res.points > 0 ? "text-[#E8002D]" : "text-[#8899a6]"}>
                                {res.points}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                {results.filter((r) => r.position >= 999).length > 0 && (
                  <div className="mt-4 border-t border-white/5 pt-4">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-[#8899a6] mb-3" style={{ fontFamily: "var(--font-display)" }}>
                      Did Not Finish / Classified
                    </h4>
                    <div className="space-y-2">
                      {results.filter((r) => r.position >= 999).map((res) => {
                        const driver = allDrivers.find((d) => d.id === res.driverId);
                        const team = allTeams.find((c) => c.id === res.constructorId);
                        return (
                          <div key={res.id} className="flex items-center gap-3 px-3 py-2 bg-black/35 border border-white/5">
                            <span className="text-[#8899a6] font-mono text-xs">DNF</span>
                            <span className="text-sm font-display text-white font-semibold">
                              {driver ? `${driver.givenName} ${driver.familyName}` : res.driverId}
                            </span>
                            {team?.logoUrl && <img src={team.logoUrl} alt={team.name} className="w-4 h-4 object-contain" />}
                            <span className="text-[10px] text-[#8899a6] ml-auto">{res.status}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-14">
                <List className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-[#8899a6] font-medium">No results available</p>
                <p className="text-[#8899a6] text-xs mt-1">This race has not occurred yet.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "radio" && (
          <div className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
              <Radio className="w-5 h-5 text-[#E8002D]" />
              <span>Team Radio</span>
            </h2>
            {radioByDriver.size === 0 ? (
              <div className="text-center py-14">
                <Radio className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-[#8899a6] font-medium">No team radio data imported</p>
                <p className="text-[#8899a6] text-xs mt-1">Team radio messages will appear here after importing OpenF1 data.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {Array.from(radioByDriver.entries()).map(([driverId, messages]) => {
                  const driver = allDrivers.find((d) => d.id === driverId);
                  return (
                    <div key={driverId}>
                      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
                        <div className="w-8 h-8 rounded-full bg-[#E8002D]/20 flex items-center justify-center text-xs font-black text-[#E8002D]">
                          {driver?.code || driverId.slice(0, 2).toUpperCase()}
                        </div>
                        <h3 className="font-display font-semibold text-sm uppercase text-white">
                          {driver ? `${driver.givenName} ${driver.familyName}` : driverId}
                        </h3>
                        <span className="text-[10px] text-[#8899a6] font-mono">{messages.length} messages</span>
                      </div>
                      <div className="space-y-2 pl-4 border-l-2 border-white/5">
                        {messages.map((msg) => (
                          <div key={msg.id} className="relative pl-4 pb-2 border-b border-white/5 last:border-b-0">
                            <div className="absolute left-[-9px] top-1.5 w-3 h-3 rounded-full bg-[#E8002D]/30 border-2 border-[#E8002D]" />
                            <div className="flex items-center gap-2 text-[10px] text-[#8899a6] font-mono mb-1">
                              <span>{new Date(msg.date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                              {msg.lap_number !== undefined && <span>Lap {msg.lap_number}</span>}
                            </div>
                            <p className="text-sm text-white/90 leading-relaxed">{msg.transcript}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "tyres" && (
          <div className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="font-display font-semibold text-lg uppercase text-white mb-6 flex items-center gap-2">
              <CircleDot className="w-5 h-5 text-[#E8002D]" />
              <span>Tyre Compound Usage</span>
            </h2>
            {raceSessionStints.length === 0 ? (
              <div className="text-center py-14">
                <CircleDot className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-[#8899a6] font-medium">No tyre data available</p>
                <p className="text-[#8899a6] text-xs mt-1">Import OpenF1 stint data to see tyre compound usage.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-[#8899a6] uppercase tracking-wider">
                      <th className="py-3 px-2 w-32">Driver</th>
                      <th className="py-3 px-2">Stints</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {results
                      .filter((r) => r.position < 999)
                      .sort((a, b) => a.position - b.position)
                      .map((res) => {
                        const driver = allDrivers.find((d) => d.id === res.driverId);
                        const stints = getDriverStints(res);
                        return (
                          <tr key={res.id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-3 px-2 font-display">
                              <div className="flex items-center gap-2">
                                <span className="text-white font-semibold">{driver?.code || res.driverId}</span>
                                <span className="text-[10px] text-[#8899a6] font-mono">
                                  P{res.position}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-2">
                              <div className="flex gap-1.5 flex-wrap items-center">
                                {stints.length > 0 ? (
                                  stints.map((stint) => (
                                    <div key={stint.id} className="flex items-center gap-1">
                                      <TireCompoundBadge compound={stint.compound} size="sm" />
                                      <span className="text-[9px] text-[#8899a6] font-mono whitespace-nowrap">
                                        L{stint.lap_start}-{stint.lap_end}
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <span className="text-[#8899a6] text-[10px]">No stint data</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
