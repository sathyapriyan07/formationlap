import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult } from "../types";
import { ChevronDown } from "lucide-react";
import LoadingBar from "../components/LoadingBar";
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
    return [...new Set(races.map((r) => r.season))].sort((a, b) => b - a);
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

  const driverStandings = useMemo(() => {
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
    return Object.entries(map)
      .map(([driverId, s]) => ({ driverId, ...s }))
      .sort((a, b) => b.points - a.points)
      .map((e, idx) => ({ ...e, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  const constructorStandings = useMemo(() => {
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
    return Object.entries(map)
      .map(([constructorId, s]) => ({ constructorId, ...s }))
      .sort((a, b) => b.points - a.points)
      .map((e, idx) => ({ ...e, position: idx + 1 }));
  }, [selectedYear, races, results, sprintResults]);

  const driverMap = new Map(drivers.map((d) => [d.id, d]));
  const constructorMap = new Map(constructors.map((c) => [c.id, c]));

  if (loading) return <><LoadingBar /><div className="min-h-screen" style={{ backgroundColor: "#15151E" }} /></>;

  const tabs = [
    { key: "drivers", label: "Drivers" },
    { key: "constructors", label: "Constructors" },
  ] as const;

  return (
    <PageTransition>
      <div
        className="min-h-screen pt-20 pb-20"
        style={{ backgroundColor: "#15151E" }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Page header */}
          <div className="pt-8 mb-10">
            <p className="f1-eyebrow mb-2">Formula 1</p>
            <h1
              className="text-3xl md:text-5xl font-black uppercase text-white tracking-tight leading-none mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Championship Standings
            </h1>
            <p className="text-[13px]" style={{ color: "#67676D" }}>
              FIA Formula One World Championship — Official Classification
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
                  backgroundColor: "#1E1E2A",
                  border: "1px solid #38383F",
                  borderRadius: 0,
                }}
              >
                {years.map((y) => (
                  <option key={y} value={y}>{y} Season</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: "#67676D" }} />
            </div>

            {/* Tabs */}
            <div
              className="flex border"
              style={{ borderColor: "#38383F", borderRadius: 0 }}
            >
              {tabs.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className="px-5 py-2.5 text-[12px] font-black uppercase tracking-widest transition-colors"
                  style={{
                    fontFamily: "var(--font-display)",
                    borderRadius: 0,
                    backgroundColor: tab === key ? "#E8002D" : "transparent",
                    color: tab === key ? "#ffffff" : "#67676D",
                    borderBottom: tab === key ? "none" : "none",
                  }}
                  onMouseEnter={(e) => { if (tab !== key) (e.currentTarget as HTMLElement).style.color = "#ffffff"; }}
                  onMouseLeave={(e) => { if (tab !== key) (e.currentTarget as HTMLElement).style.color = "#67676D"; }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Standings Table */}
          <div
            className="border overflow-hidden"
            style={{ borderColor: "#38383F", borderRadius: 0 }}
          >
            {tab === "drivers" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ fontFamily: "var(--font-mono)" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #38383F", backgroundColor: "#000" }}>
                      {["Pos", "Driver", "Team", "Wins", "Podiums", "Pts"].map((h, i) => (
                        <th
                          key={h}
                          className={`py-3 px-4 text-[10px] font-black uppercase tracking-widest ${i >= 3 ? "text-center" : ""} ${i === 5 ? "text-right" : ""}`}
                          style={{ color: "#67676D" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {driverStandings.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-[12px]" style={{ color: "#67676D" }}>
                          No driver data for this season.
                        </td>
                      </tr>
                    )}
                    {driverStandings.map((entry, i) => {
                      const dr = driverMap.get(entry.driverId);
                      const teamId = dr ? dr.id : null;
                      // find team via results
                      const teamResult = results.find(
                        (r) =>
                          r.driverId === entry.driverId &&
                          races.some((rc) => rc.id === r.raceId && rc.season === selectedYear)
                      );
                      const team = teamResult ? constructorMap.get(teamResult.constructorId) : null;
                      return (
                        <motion.tr
                          key={entry.driverId}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.03 }}
                          style={{
                            backgroundColor: i % 2 === 0 ? "#15151E" : "#1E1E2A",
                            borderBottom: "1px solid #38383F",
                            borderLeft: i === 0 ? "3px solid #E8002D" : "3px solid transparent",
                          }}
                        >
                          <td className="py-3.5 px-4">
                            <span
                              className="text-[12px] font-black tabular-nums"
                              style={{ color: i === 0 ? "#E8002D" : "#67676D", fontFamily: "var(--font-display)" }}
                            >
                              {entry.position}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/drivers/${entry.driverId}`}
                              className="flex items-center gap-3 group"
                            >
                              {dr?.imageUrl && (
                                <div className="w-8 h-8 overflow-hidden shrink-0" style={{ borderRadius: 0 }}>
                                  <img src={dr.imageUrl} alt="" className="w-full h-full object-cover" />
                                </div>
                              )}
                              <div>
                                <p
                                  className="text-[13px] font-bold text-white uppercase leading-tight group-hover:text-f1 transition-colors"
                                  style={{ fontFamily: "var(--font-display)" }}
                                >
                                  {dr ? `${dr.givenName} ${dr.familyName}` : entry.driverId}
                                </p>
                                {dr && (
                                  <p className="text-[10px] uppercase tracking-widest" style={{ color: "#67676D" }}>
                                    {dr.code}
                                  </p>
                                )}
                              </div>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              {team?.colorCode && (
                                <div className="w-1 h-5" style={{ backgroundColor: team.colorCode, borderRadius: 0 }} />
                              )}
                              <span className="text-[12px]" style={{ color: "#C4C4C4" }}>
                                {team?.name || "—"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center text-[12px] font-bold text-white">{entry.wins}</td>
                          <td className="py-3.5 px-4 text-center text-[12px] font-bold text-white">{entry.podiums}</td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="text-[14px] font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {entry.points}
                            </span>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "constructors" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ fontFamily: "var(--font-mono)" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #38383F", backgroundColor: "#000" }}>
                      {["Pos", "Constructor", "Nationality", "Wins", "Pts"].map((h, i) => (
                        <th
                          key={h}
                          className={`py-3 px-4 text-[10px] font-black uppercase tracking-widest ${i >= 3 ? "text-center" : ""} ${i === 4 ? "text-right" : ""}`}
                          style={{ color: "#67676D" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {constructorStandings.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-[12px]" style={{ color: "#67676D" }}>
                          No constructor data for this season.
                        </td>
                      </tr>
                    )}
                    {constructorStandings.map((entry, i) => {
                      const tm = constructorMap.get(entry.constructorId);
                      return (
                        <motion.tr
                          key={entry.constructorId}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.03 }}
                          style={{
                            backgroundColor: i % 2 === 0 ? "#15151E" : "#1E1E2A",
                            borderBottom: "1px solid #38383F",
                            borderLeft: i === 0 ? "3px solid #E8002D" : "3px solid transparent",
                          }}
                        >
                          <td className="py-3.5 px-4">
                            <span
                              className="text-[12px] font-black tabular-nums"
                              style={{ color: i === 0 ? "#E8002D" : "#67676D", fontFamily: "var(--font-display)" }}
                            >
                              {entry.position}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link to={`/teams/${entry.constructorId}`} className="flex items-center gap-3 group">
                              {tm?.logoUrl && (
                                <div className="w-8 h-8 shrink-0 flex items-center justify-center">
                                  <img src={tm.logoUrl} alt={tm.name} className="w-7 h-7 object-contain" />
                                </div>
                              )}
                              {tm?.colorCode && (
                                <div className="w-1 h-5" style={{ backgroundColor: tm.colorCode, borderRadius: 0 }} />
                              )}
                              <span
                                className="text-[13px] font-bold uppercase text-white group-hover:text-f1 transition-colors"
                                style={{ fontFamily: "var(--font-display)" }}
                              >
                                {tm?.name || entry.constructorId}
                              </span>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[12px]" style={{ color: "#C4C4C4" }}>
                            {tm?.nationality || "—"}
                          </td>
                          <td className="py-3.5 px-4 text-center text-[12px] font-bold text-white">{entry.wins}</td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="text-[14px] font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {entry.points}
                            </span>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
