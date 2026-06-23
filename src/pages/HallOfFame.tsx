import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult } from "../types";
import { Trophy, Award, Users, Zap, Flag, Star, RefreshCw, Crown } from "lucide-react";
import LoadingBar from "../components/LoadingBar";
import PageTransition from "../components/PageTransition";

export default function HallOfFame() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [loading, setLoading] = useState(true);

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

  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);
  const constructorMap = useMemo(() => new Map(constructors.map((c) => [c.id, c])), [constructors]);
  const raceMap = useMemo(() => new Map(races.map((r) => [r.id, r])), [races]);
  const raceSeasonMap = useMemo(() => new Map(races.map((r) => [r.id, r.season])), [races]);

  // ── Greatest Drivers (from career stats) ──
  const driverCareerStats = useMemo(() => {
    const map = new Map<string, { championships: number; wins: number; podiums: number; poles: number; points: number }>();
    for (const d of drivers) map.set(d.id, { championships: d.championships, wins: 0, podiums: 0, poles: 0, points: 0 });
    for (const r of results) {
      const s = map.get(r.driverId);
      if (!s) continue;
      s.points += r.points;
      if (r.position === 1) s.wins++;
      if (r.position >= 1 && r.position <= 3) s.podiums++;
      if (Number(r.grid) === 1) s.poles++;
    }
    for (const s of sprintResults) {
      const entry = map.get(s.driverId);
      if (entry) entry.points += s.points;
    }
    return map;
  }, [drivers, results, sprintResults]);

  const greatestDrivers = useMemo(() => {
    return [...drivers]
      .map((d) => {
        const cs = driverCareerStats.get(d.id) || { championships: 0, wins: 0, podiums: 0, poles: 0, points: 0 };
        return { ...d, careerWins: cs.wins, careerPodiums: cs.podiums, careerPoles: cs.poles, careerPoints: cs.points };
      })
      .sort((a, b) => b.championships - a.championships || b.careerWins - a.careerWins || b.careerPoles - a.careerPoles || b.careerPodiums - a.careerPodiums || b.careerPoints - a.careerPoints)
      .slice(0, 20);
  }, [drivers, driverCareerStats]);

  // ── Greatest Teams ──
  const greatestTeams = useMemo(() => {
    return [...constructors]
      .map((c) => ({
        ...c,
        score: (c.championships || 0) * 100 + c.wins * 10 + Math.round(c.points / 10),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);
  }, [constructors]);

  // ── Greatest Seasons ──
  const greatestSeasons = useMemo(() => {
    const seasonMap = new Map<string, { driverId: string; constructorId: string; season: number; points: number; wins: number; podiums: number; poles: number }>();
    for (const r of results) {
      const season = raceSeasonMap.get(r.raceId);
      if (season === undefined) continue;
      const key = `${r.driverId}_${season}`;
      if (!seasonMap.has(key)) seasonMap.set(key, { driverId: r.driverId, constructorId: r.constructorId, season, points: 0, wins: 0, podiums: 0, poles: 0 });
      const s = seasonMap.get(key)!;
      s.points += r.points;
      if (r.position === 1) s.wins++;
      if (r.position >= 1 && r.position <= 3) s.podiums++;
      if (Number(r.grid) === 1) s.poles++;
    }
    for (const s of sprintResults) {
      const season = raceSeasonMap.get(s.raceId);
      if (season === undefined) continue;
      const key = `${s.driverId}_${season}`;
      if (seasonMap.has(key)) seasonMap.get(key)!.points += s.points;
    }
    return [...seasonMap.values()]
      .sort((a, b) => b.points - a.points)
      .slice(0, 20);
  }, [results, sprintResults, raceSeasonMap]);

  // ── Greatest Rivalries ──
  const greatestRivalries = useMemo(() => {
    const raceDriverMap = new Map<string, RaceResult[]>();
    for (const r of results) {
      if (!raceDriverMap.has(r.raceId)) raceDriverMap.set(r.raceId, []);
      raceDriverMap.get(r.raceId)!.push(r);
    }
    const pairMap = new Map<string, { d1: string; d2: string; races: number; battles: number }>();
    for (const [, raceResults] of raceDriverMap) {
      for (let i = 0; i < raceResults.length; i++) {
        for (let j = i + 1; j < raceResults.length; j++) {
          const a = raceResults[i], b = raceResults[j];
          const key = a.driverId < b.driverId ? `${a.driverId}_${b.driverId}` : `${b.driverId}_${a.driverId}`;
          if (!pairMap.has(key)) pairMap.set(key, { d1: a.driverId < b.driverId ? a.driverId : b.driverId, d2: a.driverId < b.driverId ? b.driverId : a.driverId, races: 0, battles: 0 });
          const p = pairMap.get(key)!;
          p.races++;
          if (a.position > 0 && a.position < 999 && b.position > 0 && b.position < 999 && Math.abs(a.position - b.position) <= 3) {
            p.battles++;
          }
        }
      }
    }
    return [...pairMap.values()]
      .filter((p) => p.races >= 5)
      .sort((a, b) => b.battles - a.battles)
      .slice(0, 10);
  }, [results]);

  // ── Greatest Races ──
  const greatestRaces = useMemo(() => {
    const raceOvertaking = new Map<string, number>();
    const raceDrivers = new Map<string, number>();
    for (const r of results) {
      if (r.position > 0 && r.position < 999 && r.grid > 0) {
        const gained = Math.max(0, Number(r.grid) - r.position);
        raceOvertaking.set(r.raceId, (raceOvertaking.get(r.raceId) || 0) + gained);
        raceDrivers.set(r.raceId, (raceDrivers.get(r.raceId) || 0) + 1);
      }
    }
    return [...raceOvertaking.entries()]
      .map(([raceId, overtakes]) => {
        const race = raceMap.get(raceId);
        return { raceId, overtakes, drivers: raceDrivers.get(raceId) || 0, season: race?.season || 0, round: race?.round || 0, name: race?.name || raceId };
      })
      .filter((r) => r.season >= 2000 && r.drivers >= 10)
      .sort((a, b) => b.overtakes - a.overtakes)
      .slice(0, 15);
  }, [results, raceMap]);

  const rankColors = ["#FFD700", "#C0C0C0", "#CD7F32"];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <LoadingBar />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest">Loading Hall of Fame...</p>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="bg-black min-h-screen text-white pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-12">
            <h1 className="font-display text-3xl md:text-4xl font-black uppercase flex items-center gap-3">
              <Trophy className="w-8 h-8 text-[#FFD700]" />
              Hall of Fame
            </h1>
            <p className="text-[#A1A1AA] text-sm mt-2">The greatest drivers, teams, seasons, rivalries, and races in Formula 1 history.</p>
          </div>

          {/* ── 1. Greatest Drivers ── */}
          <section className="mb-16">
            <h2 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#E10600]" />
              Greatest Drivers
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {greatestDrivers.map((d, i) => (
                <Link
                  key={d.id}
                  to={`/drivers/${d.id}`}
                  className="border border-white/5 bg-[#111111] hover:bg-[#1a1a1a] transition-colors group"
                >
                  <div className="flex items-center gap-3 p-3">
                    <div className="shrink-0 w-7 text-center">
                      <span
                        className="text-sm font-black"
                        style={{ fontFamily: "var(--font-display)", color: i < 3 ? rankColors[i] : "#71717A" }}
                      >
                        #{i + 1}
                      </span>
                    </div>
                    {d.imageUrl && (
                      <img src={d.imageUrl} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">
                        {d.familyName}
                      </p>
                      <p className="text-[9px] text-[#71717A] uppercase tracking-wider truncate">{d.givenName}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-black tabular-nums">{d.championships}</p>
                      <p className="text-[8px] text-[#71717A] uppercase tracking-wider">Titles</p>
                    </div>
                  </div>
                  <div className="border-t border-white/5 flex text-[9px] text-[#A1A1AA]">
                    <div className="flex-1 text-center py-1.5 border-r border-white/5">
                      <span className="font-black text-white">{d.careerWins}</span> wins
                    </div>
                    <div className="flex-1 text-center py-1.5 border-r border-white/5">
                      <span className="font-black text-white">{d.careerPodiums}</span> podiums
                    </div>
                    <div className="flex-1 text-center py-1.5 border-r border-white/5">
                      <span className="font-black text-white">{d.careerPoles}</span> poles
                    </div>
                    <div className="flex-1 text-center py-1.5">
                      <span className="font-black text-white">{Math.round(d.careerPoints)}</span> pts
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* ── 2. Greatest Teams ── */}
          <section className="mb-16">
            <h2 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#E10600]" />
              Greatest Teams
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {greatestTeams.map((c, i) => (
                <Link
                  key={c.id}
                  to={`/teams/${c.id}`}
                  className="border border-white/5 bg-[#111111] hover:bg-[#1a1a1a] transition-colors group"
                >
                  <div className="flex items-center gap-3 p-3">
                    <div className="shrink-0 w-7 text-center">
                      <span
                        className="text-sm font-black"
                        style={{ fontFamily: "var(--font-display)", color: i < 3 ? rankColors[i] : "#71717A" }}
                      >
                        #{i + 1}
                      </span>
                    </div>
                    {c.logoUrl && (
                      <img src={c.logoUrl} alt="" className="w-10 h-10 object-contain shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">
                        {c.name}
                      </p>
                      <p className="text-[9px] text-[#71717A] uppercase tracking-wider">{c.nationality}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-black tabular-nums">{c.championships}</p>
                      <p className="text-[8px] text-[#71717A] uppercase tracking-wider">Titles</p>
                    </div>
                  </div>
                  <div className="border-t border-white/5 flex text-[9px] text-[#A1A1AA]">
                    <div className="flex-1 text-center py-1.5 border-r border-white/5">
                      <span className="font-black text-white">{c.wins}</span> wins
                    </div>
                    <div className="flex-1 text-center py-1.5 border-r border-white/5">
                      <span className="font-black text-white">{c.poles || 0}</span> poles
                    </div>
                    <div className="flex-1 text-center py-1.5">
                      <span className="font-black text-white">{Math.round(c.points)}</span> pts
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* ── 3. Greatest Seasons ── */}
          <section className="mb-16">
            <h2 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#E10600]" />
              Greatest Seasons
            </h2>
            <div className="border border-white/5 bg-[#111111] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[9px] uppercase tracking-wider text-[#71717A] border-b border-white/5">
                      <th className="py-2.5 px-3 font-bold w-8">#</th>
                      <th className="py-2.5 px-3 font-bold">Driver</th>
                      <th className="py-2.5 px-3 font-bold">Season</th>
                      <th className="py-2.5 px-3 font-bold">Team</th>
                      <th className="py-2.5 px-3 font-bold text-right">Points</th>
                      <th className="py-2.5 px-3 font-bold text-right">Wins</th>
                      <th className="py-2.5 px-3 font-bold text-right">Podiums</th>
                      <th className="py-2.5 px-3 font-bold text-right">Poles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {greatestSeasons.map((s, i) => {
                      const driver = driverMap.get(s.driverId);
                      const team = constructorMap.get(s.constructorId);
                      return (
                        <tr key={`${s.driverId}_${s.season}`} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="text-xs font-black" style={{ fontFamily: "var(--font-display)", color: i < 3 ? rankColors[i] : "#71717A" }}>
                              #{i + 1}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <Link to={`/drivers/${s.driverId}`} className="flex items-center gap-2 group">
                              {driver?.imageUrl && <img src={driver.imageUrl} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />}
                              <span className="text-xs font-bold text-white group-hover:text-[#E10600] transition-colors">{driver?.familyName || s.driverId}</span>
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 text-xs font-semibold">{s.season}</td>
                          <td className="py-2.5 px-3">
                            <Link to={`/teams/${s.constructorId}`} className="flex items-center gap-1.5 group">
                              {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                              <span className="text-[11px] text-[#A1A1AA] group-hover:text-white transition-colors">{team?.name || s.constructorId}</span>
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 text-xs font-black tabular-nums text-right">{s.points}</td>
                          <td className="py-2.5 px-3 text-xs font-black tabular-nums text-right text-[#22C55E]">{s.wins}</td>
                          <td className="py-2.5 px-3 text-xs font-black tabular-nums text-right">{s.podiums}</td>
                          <td className="py-2.5 px-3 text-xs font-black tabular-nums text-right text-[#FFD700]">{s.poles}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ── 4. Greatest Rivalries ── */}
          <section className="mb-16">
            <h2 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E10600]" />
              Greatest Rivalries
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {greatestRivalries.map((r, i) => {
                const d1 = driverMap.get(r.d1);
                const d2 = driverMap.get(r.d2);
                return (
                  <div key={`${r.d1}_${r.d2}`} className="border border-white/5 bg-[#111111] p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-[10px] font-black" style={{ fontFamily: "var(--font-display)", color: i < 3 ? rankColors[i] : "#71717A" }}>#{i + 1}</span>
                      <div className="h-px flex-1 bg-white/5" />
                    </div>
                    <div className="flex items-center justify-between">
                      <Link to={`/drivers/${r.d1}`} className="flex items-center gap-2 group flex-1 min-w-0">
                        {d1?.imageUrl && <img src={d1.imageUrl} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />}
                        <span className="text-[12px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">{d1?.familyName || r.d1}</span>
                      </Link>
                      <div className="text-center px-3 shrink-0">
                        <span className="text-[10px] font-black text-[#E10600] block" style={{ fontFamily: "var(--font-display)" }}>VS</span>
                      </div>
                      <Link to={`/drivers/${r.d2}`} className="flex items-center gap-2 group flex-1 min-w-0 justify-end">
                        <span className="text-[12px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">{d2?.familyName || r.d2}</span>
                        {d2?.imageUrl && <img src={d2.imageUrl} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />}
                      </Link>
                    </div>
                    <div className="flex items-center justify-center gap-6 mt-3 text-[10px] text-[#A1A1AA]">
                      <div className="text-center">
                        <p className="font-black text-white text-sm tabular-nums">{r.races}</p>
                        <p className="uppercase tracking-wider">races</p>
                      </div>
                      <div className="text-center">
                        <p className="font-black text-white text-sm tabular-nums">{r.battles}</p>
                        <p className="uppercase tracking-wider">close battles</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── 5. Greatest Races ── */}
          <section className="mb-16">
            <h2 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#E10600]" />
              Greatest Races
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {greatestRaces.map((race, i) => (
                <Link
                  key={race.raceId}
                  to={`/races/${race.raceId}`}
                  className="border border-white/5 bg-[#111111] hover:bg-[#1a1a1a] transition-colors group p-4"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span
                      className="text-[10px] font-black"
                      style={{ fontFamily: "var(--font-display)", color: i < 3 ? rankColors[i] : "#71717A" }}
                    >
                      #{i + 1}
                    </span>
                    <span className="text-[9px] text-[#A1A1AA] uppercase tracking-wider">{race.season} &middot; R{race.round}</span>
                  </div>
                  <p className="text-[13px] font-bold text-white group-hover:text-[#E10600] transition-colors truncate">{race.name}</p>
                  <div className="flex items-center gap-4 mt-2 text-[10px] text-[#A1A1AA]">
                    <div>
                      <span className="font-black text-white text-sm tabular-nums">{race.overtakes}</span>
                      <p className="uppercase tracking-wider">passes</p>
                    </div>
                    <div>
                      <span className="font-black text-white text-sm tabular-nums">{race.drivers}</span>
                      <p className="uppercase tracking-wider">classified</p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </PageTransition>
  );
}
