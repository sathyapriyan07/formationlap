import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, RaceResult, Race, SprintResult } from "../types";
import { RefreshCw, Users, ArrowRightLeft, Award, TrendingUp, Target, Zap, Trophy, UserMinus, UserPlus, GitCompare } from "lucide-react";
import LoadingBar from "../components/LoadingBar";
import PageTransition from "../components/PageTransition";

export default function DriverMarket() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"market" | "compare">("market");
  const [selectedYear, setSelectedYear] = useState<number>(0);
  const [driver1Id, setDriver1Id] = useState<string>("");
  const [driver2Id, setDriver2Id] = useState<string>("");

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

  const years = useMemo(() => {
    const s = new Set<number>();
    for (const race of races) if (race.season) s.add(race.season);
    return [...s].sort((a, b) => b - a);
  }, [races]);

  useEffect(() => {
    if (selectedYear === 0 && years.length > 0) setSelectedYear(years[0]);
  }, [years, selectedYear]);

  const raceSeasonMap = useMemo(() => new Map(races.map((r) => [r.id, r.season])), [races]);

  const driverFirstRace = useMemo(() => {
    const map = new Map<string, { season: number; round: number; raceId: string; raceName: string }>();
    for (const r of results) {
      const season = raceSeasonMap.get(r.raceId);
      const race = races.find((rc) => rc.id === r.raceId);
      if (!season || !race) continue;
      if (!map.has(r.driverId) || season < map.get(r.driverId)!.season || (season === map.get(r.driverId)!.season && race.round < map.get(r.driverId)!.round)) {
        map.set(r.driverId, { season, round: race.round, raceId: r.raceId, raceName: race.name });
      }
    }
    return map;
  }, [results, raceSeasonMap, races]);

  const driverLastRace = useMemo(() => {
    const map = new Map<string, { season: number; round: number; raceId: string; raceName: string }>();
    for (const r of results) {
      const season = raceSeasonMap.get(r.raceId);
      const race = races.find((rc) => rc.id === r.raceId);
      if (!season || !race) continue;
      if (!map.has(r.driverId) || season > map.get(r.driverId)!.season || (season === map.get(r.driverId)!.season && race.round > map.get(r.driverId)!.round)) {
        map.set(r.driverId, { season, round: race.round, raceId: r.raceId, raceName: race.name });
      }
    }
    return map;
  }, [results, raceSeasonMap, races]);

  const driverTransfers = useMemo(() => {
    const transfers: { driverId: string; fromTeam: string; toTeam: string; season: number }[] = [];
    for (const driver of drivers) {
      const driverResults = results.filter((r) => r.driverId === driver.id);
      const seasons = [...new Set(driverResults.map((r) => raceSeasonMap.get(r.raceId)).filter(Boolean))].sort((a, b) => (a as number) - (b as number)) as number[];
      let prevTeam = "";
      for (const season of seasons) {
        const seasonResults = driverResults.filter((r) => raceSeasonMap.get(r.raceId) === season);
        if (seasonResults.length === 0) continue;
        const teamId = seasonResults[0].constructorId;
        if (prevTeam && prevTeam !== teamId) {
          const fromTeam = constructors.find((c) => c.id === prevTeam)?.name || prevTeam;
          const toTeam = constructors.find((c) => c.id === teamId)?.name || teamId;
          transfers.push({ driverId: driver.id, fromTeam, toTeam, season });
        }
        prevTeam = teamId;
      }
    }
    return transfers.sort((a, b) => b.season - a.season);
  }, [results, drivers, raceSeasonMap, constructors]);

  const debutsThisYear = useMemo(() => {
    return [...driverFirstRace.entries()]
      .filter(([, v]) => v.season === selectedYear)
      .map(([driverId, info]) => ({ driverId, ...info }))
      .sort((a, b) => a.round - b.round);
  }, [driverFirstRace, selectedYear]);

  const driverSeasons = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const r of results) {
      const season = raceSeasonMap.get(r.raceId);
      if (season === undefined) continue;
      if (!map.has(r.driverId)) map.set(r.driverId, new Set());
      map.get(r.driverId)!.add(season);
    }
    return map;
  }, [results, raceSeasonMap]);

  const retirementsThisYear = useMemo(() => {
    const prevYear = selectedYear - 1;
    return [...driverSeasons.entries()]
      .filter(([, seasons]) => seasons.has(prevYear) && !seasons.has(selectedYear))
      .map(([driverId]) => {
        const lastRace = driverLastRace.get(driverId);
        return { driverId, season: prevYear, round: lastRace?.round ?? 0, raceId: lastRace?.raceId ?? "", raceName: lastRace?.raceName ?? "" };
      })
      .sort((a, b) => b.round - a.round);
  }, [driverSeasons, selectedYear, driverLastRace]);

  const transfersThisYear = useMemo(() => {
    return driverTransfers.filter((t) => t.season === selectedYear);
  }, [driverTransfers, selectedYear]);

  // Driver comparison data
  const compareDrivers = useMemo(() => {
    if (!driver1Id || !driver2Id) return null;
    const d1 = drivers.find((d) => d.id === driver1Id);
    const d2 = drivers.find((d) => d.id === driver2Id);
    if (!d1 || !d2) return null;
    const statsFor = (driverId: string) => {
      const res = results.filter((r) => r.driverId === driverId);
      const spr = sprintResults.filter((s) => s.driverId === driverId);
      const points = res.reduce((s, r) => s + r.points, 0) + spr.reduce((s, r) => s + r.points, 0);
      const wins = res.filter((r) => r.position === 1).length;
      const podiums = res.filter((r) => r.position >= 1 && r.position <= 3).length;
      const poles = res.filter((r) => Number(r.grid) === 1).length;
      const titles = drivers.find((d) => d.id === driverId)?.championships || 0;
      return { points, wins, podiums, poles, titles };
    };
    return { d1, d2, s1: statsFor(driver1Id), s2: statsFor(driver2Id) };
  }, [driver1Id, driver2Id, results, sprintResults, drivers]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <LoadingBar />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest">Loading market data...</p>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="bg-black min-h-screen text-white pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-black uppercase">Driver Market</h1>
              <p className="text-[#A1A1AA] text-sm mt-1">Movement, comparisons, and career milestones across the grid.</p>
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex border-b border-white/10 mb-8">
            <button
              onClick={() => setTab("market")}
              className={`py-3 px-5 text-[10px] uppercase font-bold tracking-wider flex items-center gap-2 transition-all cursor-pointer border-b-2 ${
                tab === "market" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              Driver Market
            </button>
            <button
              onClick={() => setTab("compare")}
              className={`py-3 px-5 text-[10px] uppercase font-bold tracking-wider flex items-center gap-2 transition-all cursor-pointer border-b-2 ${
                tab === "compare" ? "text-[#E10600] border-[#E10600]" : "text-[#A1A1AA] border-transparent hover:text-white"
              }`}
            >
              <GitCompare className="w-4 h-4" />
              Driver Comparison
            </button>
          </div>

          {tab === "market" && (
            <div className="space-y-10">
              {/* Year selector */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase tracking-wider text-[#A1A1AA] font-bold">Season:</span>
                <div className="flex flex-wrap gap-1.5">
                  {years.slice(0, 15).map((y) => (
                    <button
                      key={y}
                      onClick={() => setSelectedYear(y)}
                      className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        selectedYear === y ? "bg-[#E10600] text-white" : "bg-[#111111] text-[#A1A1AA] border border-white/5 hover:border-white/20"
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Debuts */}
                <div className="border border-white/5 bg-[#111111] p-5">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-white/5">
                    <UserPlus className="w-4 h-4 text-[#22C55E]" />
                    <h3 className="font-display font-bold text-sm uppercase">Debuts</h3>
                    <span className="text-[10px] text-[#A1A1AA] ml-auto">{debutsThisYear.length}</span>
                  </div>
                  {debutsThisYear.length > 0 ? (
                    <div className="space-y-2">
                      {debutsThisYear.map((d) => {
                        const driver = drivers.find((dr) => dr.id === d.driverId);
                        return (
                          <Link
                            key={d.driverId}
                            to={`/drivers/${d.driverId}`}
                            className="flex items-center gap-3 py-2 px-2 -mx-2 hover:bg-white/[0.03] transition-colors rounded-sm group"
                          >
                            {driver?.imageUrl && (
                              <img src={driver.imageUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <span className="text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors block truncate">
                                {driver?.familyName || d.driverId}
                              </span>
                              <span className="text-[8px] text-[#71717A] uppercase tracking-wider">
                                Round #{d.round}
                              </span>
                            </div>
                            <span className="text-[8px] text-[#A1A1AA] text-right leading-tight max-w-[120px] truncate">
                              {d.raceName}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[#71717A] text-xs text-center py-6">No debuts in {selectedYear}</p>
                  )}
                </div>

                {/* Not Participating */}
                <div className="border border-white/5 bg-[#111111] p-5">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-white/5">
                    <UserMinus className="w-4 h-4 text-[#E10600]" />
                    <h3 className="font-display font-bold text-sm uppercase">Not Participating</h3>
                    <span className="text-[10px] text-[#A1A1AA] ml-auto">{retirementsThisYear.length}</span>
                  </div>
                  {retirementsThisYear.length > 0 ? (
                    <div className="space-y-2">
                      {retirementsThisYear.map((d) => {
                        const driver = drivers.find((dr) => dr.id === d.driverId);
                        return (
                          <Link
                            key={d.driverId}
                            to={`/drivers/${d.driverId}`}
                            className="flex items-center gap-3 py-2 px-2 -mx-2 hover:bg-white/[0.03] transition-colors rounded-sm group"
                          >
                            {driver?.imageUrl && (
                              <img src={driver.imageUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <span className="text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors block truncate">
                                {driver?.familyName || d.driverId}
                              </span>
                              <span className="text-[8px] text-[#71717A] uppercase tracking-wider">
                                Round #{d.round}
                              </span>
                            </div>
                            <span className="text-[8px] text-[#A1A1AA] text-right leading-tight max-w-[120px] truncate">
                              {d.raceName}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[#71717A] text-xs text-center py-6">Everyone from {selectedYear - 1} is back in {selectedYear}</p>
                  )}
                </div>

                {/* Transfers */}
                <div className="border border-white/5 bg-[#111111] p-5">
                  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-white/5">
                    <ArrowRightLeft className="w-4 h-4 text-[#FFD700]" />
                    <h3 className="font-display font-bold text-sm uppercase">Transfers</h3>
                    <span className="text-[10px] text-[#A1A1AA] ml-auto">{transfersThisYear.length}</span>
                  </div>
                  {transfersThisYear.length > 0 ? (
                    <div className="space-y-2">
                      {transfersThisYear.map((t, idx) => {
                        const driver = drivers.find((dr) => dr.id === t.driverId);
                        return (
                          <Link
                            key={`${t.driverId}-${t.season}-${idx}`}
                            to={`/drivers/${t.driverId}`}
                            className="flex items-center gap-3 py-2 px-2 -mx-2 hover:bg-white/[0.03] transition-colors rounded-sm group"
                          >
                            {driver?.imageUrl && (
                              <img src={driver.imageUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <span className="text-[11px] font-bold text-white group-hover:text-[#E10600] transition-colors block truncate">
                                {driver?.familyName || t.driverId}
                              </span>
                              <div className="flex items-center gap-1 mt-0.5 text-[8px] text-[#A1A1AA]">
                                <span className="truncate max-w-[60px]">{t.fromTeam}</span>
                                <ArrowRightLeft className="w-2.5 h-2.5 shrink-0 text-[#FFD700]" />
                                <span className="truncate max-w-[60px]">{t.toTeam}</span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[#71717A] text-xs text-center py-6">No transfers in {selectedYear}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "compare" && (
            <div className="space-y-8">
              {/* Driver selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-[#A1A1AA] font-bold block mb-2">Driver 1</label>
                  <select
                    value={driver1Id}
                    onChange={(e) => setDriver1Id(e.target.value)}
                    className="w-full bg-[#111111] border border-white/10 text-white text-xs px-3 py-2.5 focus:outline-none focus:border-[#E10600] cursor-pointer appearance-none"
                  >
                    <option value="">Select driver...</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>{d.givenName} {d.familyName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-[#A1A1AA] font-bold block mb-2">Driver 2</label>
                  <select
                    value={driver2Id}
                    onChange={(e) => setDriver2Id(e.target.value)}
                    className="w-full bg-[#111111] border border-white/10 text-white text-xs px-3 py-2.5 focus:outline-none focus:border-[#E10600] cursor-pointer appearance-none"
                  >
                    <option value="">Select driver...</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>{d.givenName} {d.familyName}</option>
                    ))}
                  </select>
                </div>
              </div>

              {compareDrivers ? (
                <div className="space-y-6">
                  {/* Headers */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      {compareDrivers.d1.imageUrl && (
                        <img src={compareDrivers.d1.imageUrl} alt="" className="w-16 h-16 rounded-full object-cover mx-auto mb-2" />
                      )}
                      <h3 className="font-display font-black text-lg uppercase">{compareDrivers.d1.familyName}</h3>
                      <p className="text-[10px] text-[#A1A1AA]">{compareDrivers.d1.givenName}</p>
                    </div>
                    <div className="flex items-center justify-center">
                      <span className="text-2xl font-black text-[#E10600]">VS</span>
                    </div>
                    <div className="text-center">
                      {compareDrivers.d2.imageUrl && (
                        <img src={compareDrivers.d2.imageUrl} alt="" className="w-16 h-16 rounded-full object-cover mx-auto mb-2" />
                      )}
                      <h3 className="font-display font-black text-lg uppercase">{compareDrivers.d2.familyName}</h3>
                      <p className="text-[10px] text-[#A1A1AA]">{compareDrivers.d2.givenName}</p>
                    </div>
                  </div>

                  {/* Comparison stats */}
                  <div className="border border-white/5 bg-[#111111] p-5">
                    {[
                      { label: "Wins", key: "wins" as const },
                      { label: "Poles", key: "poles" as const },
                      { label: "Podiums", key: "podiums" as const },
                      { label: "Points", key: "points" as const },
                      { label: "Titles", key: "titles" as const },
                    ].map(({ label, key }) => {
                      const v1 = compareDrivers.s1[key];
                      const v2 = compareDrivers.s2[key];
                      const total = Math.max(v1 + v2, 1);
                      const pct1 = (v1 / total) * 100;
                      return (
                        <div key={key} className="mb-4 last:mb-0">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#A1A1AA]">{label}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-10 text-right text-sm font-black tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {v1}
                            </span>
                            <div className="flex-1 h-4 bg-black/60 relative overflow-hidden flex">
                              <div
                                className="h-full transition-all duration-500"
                                style={{ width: `${pct1}%`, backgroundColor: "#E10600", opacity: 0.8 }}
                              />
                              <div
                                className="h-full transition-all duration-500 ml-0.5"
                                style={{ width: `${100 - pct1}%`, backgroundColor: "#FFD700", opacity: 0.6 }}
                              />
                            </div>
                            <span className="w-10 text-left text-sm font-black tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {v2}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Winner callout */}
                  <div className="border border-white/5 bg-[#111111] p-5 text-center">
                    {(() => {
                      const wins1 = compareDrivers.s1.wins + compareDrivers.s1.poles + compareDrivers.s1.podiums + compareDrivers.s1.points + compareDrivers.s1.titles;
                      const wins2 = compareDrivers.s2.wins + compareDrivers.s2.poles + compareDrivers.s2.podiums + compareDrivers.s2.points + compareDrivers.s2.titles;
                      const winner = wins1 > wins2 ? compareDrivers.d1 : wins2 > wins1 ? compareDrivers.d2 : null;
                      return (
                        <>
                          {winner ? (
                            <>
                              <Trophy className="w-6 h-6 text-[#FFD700] mx-auto mb-2" />
                              <p className="text-xs text-[#A1A1AA] uppercase tracking-wider">Edge</p>
                              <p className="font-display font-black text-xl uppercase text-[#FFD700] mt-1">{winner.familyName}</p>
                            </>
                          ) : (
                            <p className="text-xs text-[#A1A1AA] uppercase tracking-wider">Perfectly matched across categories</p>
                          )}
                        </>
                      );
                    })()}
                  </div>

                  {/* At a glance */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="border border-white/5 bg-[#111111] p-4">
                      <h4 className="text-[9px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-2">At a Glance</h4>
                      <div className="space-y-2 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Nationality</span>
                          <span>{compareDrivers.d1.nationality}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Championships</span>
                          <span className="font-bold">{compareDrivers.d1.championships}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Best Season</span>
                          <span>{compareDrivers.d1.position ? `P${compareDrivers.d1.position}` : "—"}</span>
                        </div>
                      </div>
                    </div>
                    <div className="border border-white/5 bg-[#111111] p-4">
                      <h4 className="text-[9px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-2">At a Glance</h4>
                      <div className="space-y-2 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Nationality</span>
                          <span>{compareDrivers.d2.nationality}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Championships</span>
                          <span className="font-bold">{compareDrivers.d2.championships}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#A1A1AA]">Best Season</span>
                          <span>{compareDrivers.d2.position ? `P${compareDrivers.d2.position}` : "—"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-white/5 bg-[#111111] p-12 text-center">
                  <GitCompare className="w-10 h-10 text-[#A1A1AA] mx-auto mb-3" />
                  <p className="text-[#A1A1AA] text-sm">Select two drivers to compare their career stats.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
