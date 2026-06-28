import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult } from "../types";
import { ChevronDown } from "lucide-react";
import PageTransition from "../components/PageTransition";
import Tabs from "../components/ui/Tabs";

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

  if (loading) return <div className="min-h-screen" style={{ backgroundColor: "var(--app-bg)" }} />;

  return (
    <PageTransition>
      <div className="min-h-screen pt-20 pb-20" style={{ backgroundColor: "var(--app-bg)" }}>
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
          {/* Page header */}
          <div className="pt-8 mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-f1-red mb-2">Formula 1</p>
            <h1 className="text-title md:text-display font-black uppercase text-white tracking-tight leading-none mb-2">
              Championship Standings
            </h1>
            <p className="text-[13px] text-text-secondary">
              FIA Formula One World Championship — Official Classification
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none text-white font-bold text-sm pr-8 pl-4 h-11 focus:outline-none"
                style={{ backgroundColor: "var(--app-bg-elevated)", border: "1px solid var(--app-border)" }}
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y} Season</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-text-secondary" />
            </div>

            <Tabs
              tabs={[
                { key: "drivers", label: "Drivers" },
                { key: "constructors", label: "Constructors" },
              ]}
              active={tab}
              onChange={(k) => setTab(k as "drivers" | "constructors")}
            />
          </div>

          {/* Standings Table */}
          {tab === "drivers" && (
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr className="text-[11px] font-bold uppercase tracking-widest text-text-secondary" style={{ borderBottom: "1px solid var(--app-border-strong)" }}>
                    <th className="text-left py-3 px-3 w-10">POS</th>
                    <th className="text-left py-3 px-3">DRIVER</th>
                    <th className="text-left py-3 px-3 hidden md:table-cell">NATIONALITY</th>
                    <th className="text-right py-3 px-3">POINTS</th>
                    <th className="text-right py-3 px-3 hidden sm:table-cell">WINS</th>
                    <th className="text-right py-3 px-3 hidden lg:table-cell">PODIUMS</th>
                    <th className="text-right py-3 px-3 hidden lg:table-cell">POLES</th>
                  </tr>
                </thead>
                <tbody>
                  {driverStandings.length === 0 ? (
                    <tr><td colSpan={7} className="py-16 text-center text-sm text-text-secondary">No driver data for this season.</td></tr>
                  ) : (
                    driverStandings.map((entry, i) => {
                      const dr = driverMap.get(entry.driverId);
                      const teamResult = results.find(
                        (r) => r.driverId === entry.driverId && races.some((rc) => rc.id === r.raceId && rc.season === selectedYear)
                      );
                      const team = teamResult ? constructorMap.get(teamResult.constructorId) : null;
                      const teamColor = team?.colorCode || "#E10600";
                      const maxPts = driverStandings[0]?.points || 1;
                      const posColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                      const posColor = i <= 2 ? posColors[i] : "var(--app-muted)";
                      return (
                        <tr
                          key={entry.driverId}
                          className="transition-colors hover:bg-bg-elevated"
                          style={{ borderBottom: "1px solid var(--app-border)" }}
                        >
                          <td className="py-3 px-3">
                            <span className="text-sm font-bold tabular-nums font-mono" style={{ color: posColor }}>{entry.position}</span>
                          </td>
                          <td className="py-3 px-3">
                            <Link to={`/drivers/${entry.driverId}`} className="flex items-center gap-3 group">
                              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0" style={{ backgroundColor: "var(--app-bg-elevated)" }}>
                                {(dr?.poleImageUrl || dr?.imageUrl) && (
                                  <img src={dr.poleImageUrl || dr.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />}
                                  <span className="text-[10px] text-text-secondary truncate">{team?.name || "—"}</span>
                                </div>
                                <p className="text-sm font-bold text-white group-hover:text-f1-red transition-colors leading-tight truncate">
                                  {dr ? `${dr.givenName} ${dr.familyName}` : entry.driverId}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-3 hidden md:table-cell text-sm text-text-secondary">{dr?.nationality || "—"}</td>
                          <td className="py-3 px-3 text-right">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.points}</span>
                          </td>
                          <td className="py-3 px-3 text-right hidden sm:table-cell">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.wins}</span>
                          </td>
                          <td className="py-3 px-3 text-right hidden lg:table-cell">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.podiums}</span>
                          </td>
                          <td className="py-3 px-3 text-right hidden lg:table-cell">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.poles}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "constructors" && (
            <div className="overflow-x-auto">
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr className="text-[11px] font-bold uppercase tracking-widest text-text-secondary" style={{ borderBottom: "1px solid var(--app-border-strong)" }}>
                    <th className="text-left py-3 px-3 w-10">POS</th>
                    <th className="text-left py-3 px-3">TEAM</th>
                    <th className="text-left py-3 px-3 hidden md:table-cell">NATIONALITY</th>
                    <th className="text-right py-3 px-3">POINTS</th>
                    <th className="text-right py-3 px-3 hidden sm:table-cell">WINS</th>
                    <th className="text-right py-3 px-3 hidden lg:table-cell">POLES</th>
                  </tr>
                </thead>
                <tbody>
                  {constructorStandings.length === 0 ? (
                    <tr><td colSpan={6} className="py-16 text-center text-sm text-text-secondary">No constructor data for this season.</td></tr>
                  ) : (
                    constructorStandings.map((entry, i) => {
                      const tm = constructorMap.get(entry.constructorId);
                      const teamColor = tm?.colorCode || "#E10600";
                      const posColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                      const posColor = i <= 2 ? posColors[i] : "var(--app-muted)";
                      return (
                        <tr
                          key={entry.constructorId}
                          className="transition-colors hover:bg-bg-elevated"
                          style={{ borderBottom: "1px solid var(--app-border)" }}
                        >
                          <td className="py-3 px-3">
                            <span className="text-sm font-bold tabular-nums font-mono" style={{ color: posColor }}>{entry.position}</span>
                          </td>
                          <td className="py-3 px-3">
                            <Link to={`/teams/${entry.constructorId}`} className="flex items-center gap-3 group">
                              <div className="w-8 h-8 shrink-0 flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "50%" }}>
                                {tm?.logoUrl && <img src={tm.logoUrl} alt="" className="w-5 h-5 object-contain" />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-white group-hover:text-f1-red transition-colors leading-tight truncate">
                                  {tm?.name || entry.constructorId}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3 px-3 hidden md:table-cell text-sm text-text-secondary">
                            {tm?.nationalityImageUrl && <img src={tm.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}
                            {tm?.nationality || "—"}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.points}</span>
                          </td>
                          <td className="py-3 px-3 text-right hidden sm:table-cell">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.wins}</span>
                          </td>
                          <td className="py-3 px-3 text-right hidden lg:table-cell">
                            <span className="text-sm font-bold tabular-nums text-white font-mono">{entry.poles}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
