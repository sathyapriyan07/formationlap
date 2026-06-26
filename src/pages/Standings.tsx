import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult } from "../types";
import { ChevronDown } from "lucide-react";
import PageTransition from "../components/PageTransition";

export default function Standings() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"drivers" | "constructors">("drivers");
  const [selectedYear, setSelectedYear] = useState<number>(0);

  const years = useMemo(() => {
    return [...new Set(races.map((r) => r.season as number))].sort((a: number, b: number) => b - a);
  }, [races]);

  useEffect(() => {
    if (years.length > 0 && selectedYear === 0) setSelectedYear(years[0]);
  }, [years, selectedYear]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [d, c, r, res, spr] = await Promise.all([
          db.getDrivers(), db.getConstructors(), db.getRaces(), db.getResults(), db.getSprintResults(),
        ]);
        setDrivers(d); setConstructors(c); setRaces(r); setResults(res); setSprintResults(spr);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    }
    load();
  }, []);

  type DriverStandingEntry = { driverId: string; points: number; wins: number; podiums: number; poles: number; position: number };
  const driverStandings = useMemo((): DriverStandingEntry[] => {
    if (!selectedYear) return [];
    const yearRaceIds = new Set(races.filter((r) => r.season === selectedYear).map((r) => r.id));
    const yr = results.filter((r) => yearRaceIds.has(r.raceId));
    const ys = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
    const map: Record<string, { points: number; wins: number; podiums: number; poles: number }> = {};
    for (const r of [...yr, ...ys]) {
      if (!map[r.driverId]) map[r.driverId] = { points: 0, wins: 0, podiums: 0, poles: 0 };
      map[r.driverId].points += r.points;
    }
    for (const r of yr) {
      if (r.position === 1) map[r.driverId].wins += 1;
      if (r.position <= 3) map[r.driverId].podiums += 1;
      if (Number(r.grid) === 1) map[r.driverId].poles += 1;
    }
    return (Object.entries(map) as [string, { points: number; wins: number; podiums: number; poles: number }][])
      .map(([driverId, s]) => ({ driverId, points: s.points, wins: s.wins, podiums: s.podiums, poles: s.poles }))
      .sort((a, b) => b.points - a.points)
      .map((e, idx) => ({ ...e, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  type ConstructorStandingEntry = { constructorId: string; points: number; wins: number; poles: number; position: number };
  const constructorStandings = useMemo((): ConstructorStandingEntry[] => {
    if (!selectedYear) return [];
    const yearRaceIds = new Set(races.filter((r) => r.season === selectedYear).map((r) => r.id));
    const yr = results.filter((r) => yearRaceIds.has(r.raceId));
    const ys = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
    const map: Record<string, { points: number; wins: number; poles: number }> = {};
    for (const r of [...yr, ...ys]) {
      if (!map[r.constructorId]) map[r.constructorId] = { points: 0, wins: 0, poles: 0 };
      map[r.constructorId].points += r.points;
    }
    for (const r of yr) {
      if (r.position === 1) map[r.constructorId].wins += 1;
      if (Number(r.grid) === 1) map[r.constructorId].poles += 1;
    }
    return (Object.entries(map) as [string, { points: number; wins: number; poles: number }][])
      .map(([constructorId, s]) => ({ constructorId, points: s.points, wins: s.wins, poles: s.poles }))
      .sort((a, b) => b.points - a.points)
      .map((e, idx) => ({ ...e, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  const driverMap = new Map(drivers.map((d) => [d.id, d]));
  const constructorMap = new Map(constructors.map((c) => [c.id, c]));

  if (loading) return <div className="min-h-screen" style={{ backgroundColor: "#000000" }} />;

  const tabs = [
    { key: "drivers", label: "Drivers" },
    { key: "constructors", label: "Constructors" },
  ] as const;

  return (
    <PageTransition>
      <div
        className="min-h-screen pt-20 pb-20"
        style={{ backgroundColor: "#000000" }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Page header */}
          <div className="pt-8 mb-10">
            <p className="text-[10px] uppercase tracking-widest font-bold mb-2" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Formula 1</p>
            <h1
              className="text-3xl md:text-5xl font-black uppercase text-white tracking-tight leading-none mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Championship Standings
            </h1>
            <p className="text-[13px]" style={{ color: "#A1A1AA" }}>
              FIA Formula One World Championship \u2014 Official Classification
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            {/* Year selector */}
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none text-white font-bold text-sm pr-8 pl-4 py-2.5 focus:outline-none"
                style={{
                  fontFamily: "var(--font-display)",
                  backgroundColor: "#111111",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 0,
                }}
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y} Season</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: "#A1A1AA" }} />
            </div>

            {/* Tabs - flat underline style */}
            <div className="flex gap-0">
              {tabs.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className="px-5 py-2.5 text-[12px] font-black uppercase tracking-widest transition-colors"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: tab === key ? "#ffffff" : "#A1A1AA",
                    borderBottom: tab === key ? "2px solid #E10600" : "2px solid transparent",
                  }}
                  onMouseEnter={(e) => { if (tab !== key) (e.currentTarget as HTMLElement).style.color = "#ffffff"; }}
                  onMouseLeave={(e) => { if (tab !== key) (e.currentTarget as HTMLElement).style.color = "#A1A1AA"; }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Standings Table */}
          <div
            className="border border-white/5"
            style={{ borderRadius: 0 }}
          >
            {tab === "drivers" && (
              <div>
                {driverStandings.length === 0 ? (
                  <div className="py-16 text-center text-[12px]" style={{ color: "#A1A1AA" }}>
                    No driver data for this season.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {driverStandings.map((entry, i) => {
                      const dr = driverMap.get(entry.driverId);
                      const teamResult = results.find(
                        (r) =>
                          r.driverId === entry.driverId &&
                          races.some((rc) => rc.id === r.raceId && rc.season === selectedYear)
                      );
                      const team = teamResult ? constructorMap.get(teamResult.constructorId) : null;
                      const teamColor = team?.colorCode || "#E10600";
                      return (
                        <Link
                          key={entry.driverId}
                          to={`/drivers/${entry.driverId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#111111",
                            border: "1px solid #1C1C1C",
                            borderLeftWidth: "4px",
                            borderLeftColor: i === 0 ? "#E10600" : teamColor,
                          }}
                          onMouseEnter={(e) => {
                            const c = i === 0 ? "#E10600" : teamColor;
                            (e.currentTarget as HTMLElement).style.borderColor = c;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                          }}
                          onMouseLeave={(e) => {
                            const c = i === 0 ? "#E10600" : teamColor;
                            (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: i === 0 ? "#E10600" : teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <span className="text-xl font-black tabular-nums" style={{ color: i === 0 ? "#E10600" : "#A1A1AA", fontFamily: "var(--font-display)" }}>
                              {entry.position}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 w-8 h-8 flex items-center justify-center">
                            {team?.logoUrl ? (
                              <img src={team.logoUrl} alt={team.name} className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-1.5 h-6" style={{ backgroundColor: team?.colorCode || "#666" }} />
                            )}
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {dr ? `#${dr.permanentNumber} \u00b7 ${dr.code}` : entry.driverId}
                            </span>
                            {dr && (
                              <div style={{ fontFamily: "var(--font-display)" }}>
                                <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                              </div>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: "#E10600" }}>{entry.points}</span>
                            <span className="text-[9px] text-[#A1A1AA] ml-1">pts</span>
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
                )}
              </div>
            )}

            {tab === "constructors" && (
              <div>
                {constructorStandings.length === 0 ? (
                  <div className="py-16 text-center text-[12px]" style={{ color: "#A1A1AA" }}>
                    No constructor data for this season.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {constructorStandings.map((entry, i) => {
                      const tm = constructorMap.get(entry.constructorId);
                      const teamColor = tm?.colorCode || "#E10600";
                      return (
                        <Link
                          key={entry.constructorId}
                          to={`/teams/${entry.constructorId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#111111",
                            border: "1px solid #1C1C1C",
                            borderLeftWidth: "4px",
                            borderLeftColor: i === 0 ? "#E10600" : teamColor,
                          }}
                          onMouseEnter={(e) => {
                            const c = i === 0 ? "#E10600" : teamColor;
                            (e.currentTarget as HTMLElement).style.borderColor = c;
                            (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                          }}
                          onMouseLeave={(e) => {
                            const c = i === 0 ? "#E10600" : teamColor;
                            (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = c;
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: i === 0 ? "#E10600" : teamColor }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <span className="text-xl font-black tabular-nums" style={{ color: i === 0 ? "#E10600" : "#A1A1AA", fontFamily: "var(--font-display)" }}>
                              {entry.position}
                            </span>
                          </div>

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <div className="w-8 h-8 overflow-hidden flex items-center justify-center">
                              {tm?.logoUrl ? (
                                <img src={tm.logoUrl} alt={tm.name} className="w-full h-full object-contain" />
                              ) : (
                                <div className="w-1.5 h-6" style={{ backgroundColor: teamColor }} />
                              )}
                            </div>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <span className="text-[10px] font-bold uppercase tracking-widest block" style={{ color: teamColor, fontFamily: "var(--font-display)" }}>
                              {tm?.name || entry.constructorId}
                            </span>
                            {tm && (
                              <span className="text-[9px] text-[#A1A1AA]">{tm.nationalityImageUrl && <img src={tm.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}{tm.nationality}</span>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: "#E10600" }}>{entry.points}</span>
                            <span className="text-[9px] text-[#A1A1AA] ml-1">pts</span>
                            <br />
                            <span className="text-[11px] font-bold text-white">{entry.wins}</span>
                            <span className="text-[9px] text-[#A1A1AA] ml-1">{entry.wins === 1 ? "win" : "wins"}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
