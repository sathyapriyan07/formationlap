import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import ContentRail from "../components/ContentRail";
import PageTransition from "../components/PageTransition";
import Badge from "../components/ui/Badge";
import Section from "../components/ui/Section";
import HorizontalRail from "../components/ui/HorizontalRail";
import StatCard from "../components/ui/StatCard";
import Button from "../components/ui/Button";
import { SkeletonHero, SkeletonCard } from "../components/ui/Skeleton";
import { ChevronRight } from "lucide-react";

const FALLBACK_DRIVER_IMAGE = "https://placehold.co/640x900/111111/ffffff/png?text=DRIVER";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(3);
  return `${m}:${s.padStart(6, "0")}`;
}

export default function Home() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [upcomingRace, setUpcomingRace] = useState<Race | null>(null);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHomeData() {
      try {
        setLoading(true);
        const [loadedDrivers, loadedTeams, loadedCircuits, loadedRaces, loadedAllResults, loadedSprints] =
          await Promise.all([
            db.getDrivers(),
            db.getConstructors(),
            db.getCircuits(),
            db.getRaces(),
            db.getResults(),
            db.getSprintResults(),
          ]);
        setDrivers(loadedDrivers);
        setConstructors(loadedTeams);
        setCircuits(loadedCircuits);
        setRaces(loadedRaces);
        setAllResults(loadedAllResults);
        setSprintResults(loadedSprints);

        const upcoming = loadedRaces
          .filter((r) => r.status === "upcoming")
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
        setUpcomingRace(upcoming || loadedRaces.sort((a, b) => b.round - a.round)[0] || null);
      } catch (err) {
        console.error("Error loading homepage:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchHomeData();
  }, []);

  useEffect(() => {
    if (!upcomingRace) return;
    function tick() {
      const now = new Date().getTime();
      const raceDate = new Date(upcomingRace.date + "T" + (upcomingRace.time || "00:00:00Z")).getTime();
      const diff = Math.max(0, raceDate - now);
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [upcomingRace]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--app-bg)" }}>
        <p className="text-[11px] uppercase tracking-widest font-bold text-text-secondary">Loading FOneGrid...</p>
      </div>
    );
  }

  const latestYear = races.length > 0 ? Math.max(...races.map((r) => r.season)) : 0;
  const yearRaceIds = new Set(races.filter((r) => r.season === latestYear).map((r) => r.id));
  const yearResults = allResults.filter((r) => yearRaceIds.has(r.raceId));
  const yearSprints = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
  const allYearResults = [...yearResults, ...yearSprints];

  const driverStandings: Record<string, number> = {};
  for (const r of allYearResults) {
    driverStandings[r.driverId] = (driverStandings[r.driverId] || 0) + r.points;
  }
  const topDrivers = Object.entries(driverStandings)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  const constructorStandings: Record<string, number> = {};
  for (const r of allYearResults) {
    constructorStandings[r.constructorId] = (constructorStandings[r.constructorId] || 0) + r.points;
  }
  const topConstructors = Object.entries(constructorStandings)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  const racePodiums: Record<string, { code: string; teamLogo?: string }[]> = {};
  for (const race of races) {
    if (race.status !== "completed") continue;
    const top3 = allResults
      .filter(r => r.raceId === race.id && r.position >= 1 && r.position <= 3)
      .sort((a, b) => a.position - b.position);
    racePodiums[race.id] = top3.map(r => {
      const d = drivers.find(drv => drv.id === r.driverId);
      const team = constructors.find(c => c.id === r.constructorId);
      return { code: d?.code || r.driverId, teamLogo: team?.logoUrl };
    });
  }

  return (
    <PageTransition>
      <div style={{ backgroundColor: "var(--app-bg)" }}>
        {/* ─── HERO ─── */}
        {upcomingRace && (() => {
          const circuit = circuits.find((c) => c.id === upcomingRace.circuitId);
          const raceDate = new Date(upcomingRace.date + "T" + (upcomingRace.time || "00:00:00Z"));
          const formattedDate = raceDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
          const formattedTime = raceDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
          return (
            <section className="relative" style={{ height: "100svh", minHeight: 600 }}>
              {/* Background */}
              {circuit?.imageUrl && (
                <img
                  src={circuit.imageUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ filter: "brightness(0.35) saturate(0.4)" }}
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background: `
                    radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.6) 100%),
                    linear-gradient(to bottom, transparent 40%, var(--app-bg) 100%)
                  `,
                }}
              />
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-f1-red" style={{ opacity: 0.6 }} />

              {/* Content */}
              <div className="relative z-10 h-full flex flex-col justify-center px-4 md:px-8 lg:px-12 max-w-[1440px] mx-auto">
                <div className="max-w-3xl">
                  <p className="text-[12px] font-mono font-bold tracking-[0.15em] text-text-secondary mb-4">
                    ROUND {String(upcomingRace.round).padStart(2, "0")}
                  </p>
                  <h1 className="text-hero font-black uppercase text-white leading-[0.95] tracking-[-0.03em] mb-4">
                    {upcomingRace.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:text-base text-text-secondary mb-8">
                    <span>{formattedDate}</span>
                    <span className="w-1 h-1 rounded-full bg-text-tertiary" />
                    <span>{circuit?.name || upcomingRace.circuitId.replace(/-/g, " ")}</span>
                    {circuit?.locality && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-text-tertiary" />
                        <span>{circuit.locality}, {circuit.country}</span>
                      </>
                    )}
                    <span className="w-1 h-1 rounded-full bg-text-tertiary" />
                    <span>{formattedTime}</span>
                  </div>

                  {/* Countdown */}
                  {upcomingRace.status === "upcoming" && (
                    <div className="flex items-center gap-0 mb-10">
                      {[
                        { label: "DAYS", value: countdown.days },
                        { label: "HRS", value: countdown.hours },
                        { label: "MIN", value: countdown.minutes },
                        { label: "SEC", value: countdown.seconds },
                      ].map((unit, i) => (
                        <div key={unit.label} className="flex items-center">
                          <div className="text-center min-w-[64px]">
                            <p className="text-[28px] md:text-[36px] font-bold tabular-nums text-white leading-none font-mono">
                              {String(unit.value).padStart(2, "0")}
                            </p>
                            <p className="text-[9px] font-semibold tracking-[0.15em] text-text-tertiary mt-1">
                              {unit.label}
                            </p>
                          </div>
                          {i < 3 && <span className="text-[20px] text-text-tertiary mx-2 md:mx-3 font-mono">:</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* CTAs */}
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/races/${upcomingRace.id}`}
                      className="inline-flex items-center justify-center h-12 px-8 text-[11px] font-bold uppercase tracking-widest bg-f1-red text-white hover:bg-f1-red-dark transition-colors"
                    >
                      Race Schedule
                    </Link>
                    <Link
                      to="/standings"
                      className="inline-flex items-center justify-center h-12 px-8 text-[11px] font-bold uppercase tracking-widest border transition-colors text-text-secondary hover:text-white"
                      style={{ borderColor: "rgba(255,255,255,0.16)" }}
                    >
                      Standings
                    </Link>
                  </div>
                </div>
              </div>

              {/* Scroll indicator */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="w-px h-10"
                  style={{ backgroundColor: "rgba(255,255,255,0.3)" }}
                />
              </div>
            </section>
          );
        })()}

        <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
          {/* ─── CHAMPIONSHIP STANDINGS ─── */}
          <Section
            eyebrow="Formula 1"
            title={`${latestYear} Championship Standings`}
            action={
              <Link to="/standings" className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                Full Standings <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Drivers Podium */}
              <div style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)" }}>
                <div className="px-5 py-3.5" style={{ borderBottom: "1px solid var(--app-border)" }}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-secondary">Drivers</p>
                </div>
                <div className="flex items-end justify-center gap-3 md:gap-4 px-5 pt-6 pb-8">
                  {(() => {
                    const podiumOrder = [1, 0, 2];
                    const colors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                    const sizes = ["flex-[1]", "flex-[1]", "flex-[1]"];
                    const heights = ["h-40", "h-40", "h-40"];

                    return podiumOrder.map((idx) => {
                      const entry = topDrivers[idx];
                      if (!entry) return null;
                      const [driverId, pts] = entry;
                      const driver = drivers.find((d) => d.id === driverId);
                      const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                      const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                      const position = idx + 1;
                      const color = colors[idx] || "var(--app-muted)";
                      const size = sizes[idx];
                      const imgHeight = heights[idx];

                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className={`${size} flex flex-col items-center text-center group`}
                        >
                          <div className={`relative w-full ${imgHeight} overflow-hidden mb-2`}>
                            {(driver?.poleImageUrl || driver?.imageUrl) && (
                              <img
                                src={driver.poleImageUrl || driver.imageUrl}
                                alt=""
                                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                            <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ backgroundColor: team?.colorCode || "#E10600" }} />
                          </div>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                            <p className="text-sm font-bold text-white leading-tight truncate">{driver?.code || driverId}</p>
                          </div>
                          <p className="text-base font-bold tabular-nums text-white font-mono mt-1">{pts}</p>
                          <p className="text-[8px] uppercase tracking-widest text-text-secondary">PTS</p>
                        </Link>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Constructors */}
              <div style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)" }}>
                <div className="px-5 py-3.5" style={{ borderBottom: "1px solid var(--app-border)" }}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-text-secondary">Constructors</p>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {topConstructors.slice(0, 5).map(([constructorId, pts], i) => {
                    const team = constructors.find((c) => c.id === constructorId);
                    const posColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                    const color = i <= 2 ? posColors[i] : "var(--app-muted)";
                    const maxPts = topConstructors[0]?.[1] || 1;
                    return (
                      <Link
                        key={constructorId}
                        to={`/teams/${constructorId}`}
                        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-bg-elevated"
                        style={{ borderLeft: `3px solid ${team?.colorCode || "#E10600"}` }}
                      >
                        <span className="w-6 text-sm font-bold tabular-nums text-center font-mono" style={{ color }}>{i + 1}</span>
                        {team?.logoUrl && (
                          <div className="w-9 h-9 shrink-0 flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "50%" }}>
                            <img src={team.logoUrl} alt="" className="w-5 h-5 object-contain" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white leading-tight truncate">{team?.name || constructorId}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-base font-bold tabular-nums text-white font-mono">{pts}</p>
                          <p className="text-[8px] uppercase tracking-widest text-text-secondary">PTS</p>
                        </div>
                        <div className="w-16 h-1 shrink-0 hidden sm:block" style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
                          <div className="h-full transition-all" style={{ width: `${Math.max(8, (pts / maxPts) * 100)}%`, backgroundColor: color }} />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </Section>

          <div className="f1-divider" />

          {/* ─── LATEST RESULTS ─── */}
          {(() => {
            const completed = races.filter((r) => r.status === "completed" && r.season === latestYear).sort((a, b) => b.round - a.round);
            const latestRace = completed[0];
            if (!latestRace) return null;
            const raceResults = allResults.filter((r) => r.raceId === latestRace.id).sort((a, b) => a.position - b.position);
            const winner = raceResults.find((r) => r.position === 1);
            const winnerDriver = winner ? drivers.find((d) => d.id === winner.driverId) : null;
            const winnerTeam = winner ? constructors.find((c) => c.id === winner.constructorId) : null;
            const p2 = raceResults.find((r) => r.position === 2);
            const p2Driver = p2 ? drivers.find((d) => d.id === p2.driverId) : null;
            const p2Team = p2 ? constructors.find((c) => c.id === p2.constructorId) : null;
            const p3 = raceResults.find((r) => r.position === 3);
            const p3Driver = p3 ? drivers.find((d) => d.id === p3.driverId) : null;
            const p3Team = p3 ? constructors.find((c) => c.id === p3.constructorId) : null;
            const circuit = circuits.find((c) => c.id === latestRace.circuitId);
            const formattedDate = new Date(latestRace.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
            const winnerTime = winner?.time ? formatTime(parseFloat(winner.time.replace(/[^0-9.]/g, "")) / 1000) : null;

            const PodiumCard = ({ driver, team, time, position, color, size = "md" }: { driver?: Driver | null; team?: Constructor | null; time?: string | null; position: number; color: string; size?: "sm" | "md" | "lg" }) => (
              <div
                className={`flex flex-col items-center text-center ${size === "lg" ? "py-8 px-6" : "py-6 px-4"}`}
                style={{
                  backgroundColor: "var(--app-surface)",
                  border: "1px solid var(--app-border)",
                  borderTop: `3px solid ${team?.colorCode || "#E10600"}`,
                  flex: size === "lg" ? "1.2" : "1",
                }}
              >
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden mb-3" style={{ backgroundColor: "var(--app-bg-elevated)" }}>
                  {(driver?.poleImageUrl || driver?.imageUrl) && (
                    <img src={driver.poleImageUrl || driver.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                  )}
                </div>
                <p className="text-[20px] md:text-[24px] font-bold tabular-nums leading-none mb-1 font-mono" style={{ color }}>P{position}</p>
                <p className="text-sm font-bold text-white leading-tight truncate max-w-full">{driver?.familyName || "—"}</p>
                {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-5 h-5 object-contain mt-1.5" />}
                {time && <p className="text-[11px] font-mono text-text-secondary mt-2">{time}</p>}
              </div>
            );

            return (
              <Section
                eyebrow="Formula 1"
                title="Latest Results"
                action={
                  <Link to={`/races/${latestRace.id}`} className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                    Race Centre <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                }
              >
                <div className="mb-4">
                  <p className="text-sm font-bold text-white">{latestRace.name}</p>
                  <p className="text-[12px] text-text-secondary mt-0.5">{circuit?.name || latestRace.circuitId.replace(/-/g, " ")} &middot; {formattedDate}</p>
                </div>
                <div className="flex gap-3 md:gap-4">
                  <PodiumCard driver={p2Driver} team={p2Team} time={p2?.time} position={2} color="#C4C4C4" size="sm" />
                  <PodiumCard driver={winnerDriver} team={winnerTeam} time={winnerTime} position={1} color="#fbbf24" size="lg" />
                  <PodiumCard driver={p3Driver} team={p3Team} time={p3?.time} position={3} color="#cd7f32" size="sm" />
                </div>
              </Section>
            );
          })()}

          <div className="f1-divider" />

          {/* ─── CONSTRUCTORS RAIL ─── */}
          <Section
            eyebrow="Formula 1"
            title="Constructors"
            action={
              <Link to="/teams" className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <HorizontalRail>
              {constructors.map((c) => {
                const color = c.colorCode || "#E10600";
                return (
                  <Link
                    key={c.id}
                    to={`/teams/${c.id}`}
                    className="content-rail-item flex-none w-64 md:w-72 group"
                    style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)", aspectRatio: "16 / 9" }}
                  >
                    <div style={{ height: 4, backgroundColor: color }} />
                    <div className="p-5 flex flex-col items-center justify-center h-[calc(100%-4px)]">
                      {c.logoUrl && (
                        <img src={c.logoUrl} alt={c.name} className="w-14 h-14 md:w-16 md:h-16 object-contain mb-3" />
                      )}
                      <h3 className="text-sm font-bold uppercase text-white text-center leading-tight">{c.name}</h3>
                      <div className="flex gap-4 mt-3 pt-3 w-full justify-center" style={{ borderTop: "1px solid var(--app-border)" }}>
                        <div className="text-center">
                          <p className="text-base font-bold tabular-nums text-white font-mono">{c.points}</p>
                          <p className="text-[8px] uppercase tracking-wider text-text-secondary">PTS</p>
                        </div>
                        <div className="text-center">
                          <p className="text-base font-bold tabular-nums text-white font-mono">{c.wins}</p>
                          <p className="text-[8px] uppercase tracking-wider text-text-secondary">WINS</p>
                        </div>
                        <div className="text-center">
                          <p className="text-base font-bold tabular-nums text-white font-mono">{c.championships}</p>
                          <p className="text-[8px] uppercase tracking-wider text-text-secondary">TITLES</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </HorizontalRail>
          </Section>

          <div className="f1-divider" />

          {/* ─── UPCOMING RACES ─── */}
          {races.filter((rc) => rc.season === latestYear && rc.status === "upcoming").length > 0 && (
            <>
              <Section
                eyebrow="Race Calendar"
                title="Upcoming Races"
                action={
                  <Link to="/races" className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                    View All <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                }
              >
                <HorizontalRail>
                  {races
                    .filter((rc) => rc.season === latestYear && rc.status === "upcoming")
                    .sort((a, b) => a.round - b.round)
                    .map((rc) => {
                      const circuit = circuits.find((ci) => ci.id === rc.circuitId);
                      const formattedDate = new Date(rc.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                      return (
                        <Link
                          key={rc.id}
                          to={`/races/${rc.id}`}
                          className="content-rail-item flex-none w-64 md:w-72 group relative block overflow-hidden"
                          style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)", aspectRatio: "16 / 9" }}
                        >
                          {circuit?.imageUrl && (
                            <img src={circuit.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "brightness(0.3)" }} />
                          )}
                          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, var(--app-bg) 0%, transparent 50%)" }} />
                          <div className="relative z-10 h-full flex flex-col justify-between p-4">
                            <div className="flex items-start justify-between">
                              <Badge variant="upcoming">R{rc.round}</Badge>
                            </div>
                            <div>
                              <p className="text-sm font-bold uppercase text-white leading-tight line-clamp-2">{rc.name}</p>
                              {circuit && (
                                <p className="text-[11px] text-text-secondary mt-1">{circuit.locality}, {circuit.country}</p>
                              )}
                              <p className="text-[10px] text-text-secondary mt-0.5">{formattedDate}</p>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                </HorizontalRail>
              </Section>
              <div className="f1-divider" />
            </>
          )}

          {/* ─── COMPLETED RACES ─── */}
          {races.filter((rc) => rc.season === latestYear && rc.status === "completed").length > 0 && (
            <>
              <Section
                eyebrow="Race Calendar"
                title="Completed Races"
                action={
                  <Link to="/races" className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                    View All <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                }
              >
                <HorizontalRail>
                  {races
                    .filter((rc) => rc.season === latestYear && rc.status === "completed")
                    .sort((a, b) => b.round - a.round)
                    .map((rc) => {
                      const circuit = circuits.find((ci) => ci.id === rc.circuitId);
                      const formattedDate = new Date(rc.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                      const podium = racePodiums[rc.id] || [];
                      return (
                        <Link
                          key={rc.id}
                          to={`/races/${rc.id}`}
                          className="content-rail-item flex-none w-64 md:w-72 group relative block overflow-hidden"
                          style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)", aspectRatio: "16 / 9", opacity: 0.65 }}
                        >
                          {circuit?.imageUrl && (
                            <img src={circuit.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "brightness(0.25) grayscale(0.5)" }} />
                          )}
                          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, var(--app-bg) 0%, transparent 50%)" }} />
                          <div className="relative z-10 h-full flex flex-col justify-between p-4">
                            <div className="flex items-start justify-between">
                              <Badge variant="completed">R{rc.round}</Badge>
                            </div>
                            <div>
                              <p className="text-sm font-bold uppercase text-white leading-tight line-clamp-2">{rc.name}</p>
                              {circuit && (
                                <p className="text-[11px] text-text-secondary mt-1">{circuit.locality}, {circuit.country}</p>
                              )}
                              <p className="text-[10px] text-text-secondary mt-0.5">{formattedDate}</p>
                              {podium.length > 0 && (
                                <div className="flex items-center gap-2 mt-2 pt-2" style={{ borderTop: "1px solid var(--app-border)" }}>
                                  {podium.map((entry, i) => (
                                    <span key={i} className="text-[10px] font-bold font-mono" style={{ color: i === 0 ? "#fbbf24" : i === 1 ? "#C4C4C4" : "#cd7f32" }}>
                                      {entry.code}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                </HorizontalRail>
              </Section>
              <div className="f1-divider" />
            </>
          )}

          {/* ─── SEASON STATISTICS ─── */}
          {(() => {
            const seasonRaceIds = new Set(races.filter((r) => r.season === latestYear).map((r) => r.id));
            const seasonResults = allResults.filter((r) => seasonRaceIds.has(r.raceId));
            const wins: Record<string, number> = {};
            const poles: Record<string, number> = {};
            const podiums: Record<string, number> = {};
            const fastestLaps: Record<string, number> = {};
            for (const r of seasonResults) {
              if (r.position === 1) wins[r.driverId] = (wins[r.driverId] || 0) + 1;
              if (r.grid === 1) poles[r.driverId] = (poles[r.driverId] || 0) + 1;
              if (r.position >= 1 && r.position <= 3) podiums[r.driverId] = (podiums[r.driverId] || 0) + 1;
              if (r.fastestLapRank === 1) fastestLaps[r.driverId] = (fastestLaps[r.driverId] || 0) + 1;
            }
            const topWins = Object.entries(wins).sort(([, a], [, b]) => b - a)[0];
            const topPoles = Object.entries(poles).sort(([, a], [, b]) => b - a)[0];
            const topPodiums = Object.entries(podiums).sort(([, a], [, b]) => b - a)[0];
            const topFastestLaps = Object.entries(fastestLaps).sort(([, a], [, b]) => b - a)[0];

            const statEntries = [
              { label: "Most Wins", entry: topWins },
              { label: "Most Poles", entry: topPoles },
              { label: "Most Podiums", entry: topPodiums },
              { label: "Most Fastest Laps", entry: topFastestLaps },
            ];

            return (
              <Section eyebrow="Formula 1" title={`${latestYear} Season Statistics`}>
                <HorizontalRail>
                  {statEntries.map((stat) => {
                    const [driverId, count] = stat.entry || ["—", 0];
                    const driver = drivers.find((d) => d.id === driverId);
                    const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                    const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                    return (
                      <div
                        key={stat.label}
                        className="content-rail-item flex-none w-56"
                        style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)", aspectRatio: "1 / 1" }}
                      >
                        <div className="p-5 flex flex-col justify-between h-full">
                          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-secondary">{stat.label}</p>
                          {driver ? (
                            <div>
                              <div className="flex items-center gap-1.5 mb-1">
                                {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />}
                                <span className="text-[10px] text-text-secondary truncate">{team?.name || "—"}</span>
                              </div>
                              <p className="text-lg font-bold text-white leading-tight truncate">{driver.familyName}</p>
                              <p className="text-[28px] font-bold tabular-nums text-white mt-2 font-mono">{count}</p>
                              <p className="text-[9px] text-text-secondary mt-0.5">{stat.label.replace("Most ", "")}</p>
                            </div>
                          ) : (
                            <p className="text-sm text-text-secondary">No data</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </HorizontalRail>
              </Section>
            );
          })()}

          <div className="f1-divider" />

          {/* ─── CIRCUITS RAIL ─── */}
          <Section
            eyebrow="Tracks"
            title="F1 Circuits"
            action={
              <Link to="/circuits" className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-text-secondary hover:text-white transition-colors">
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <HorizontalRail>
              {circuits.map((circ) => (
                <Link
                  key={circ.id}
                  to={`/circuits/${circ.id}`}
                  className="content-rail-item flex-none w-64 md:w-72 group relative block overflow-hidden"
                  style={{ backgroundColor: "var(--app-surface)", border: "1px solid var(--app-border)", aspectRatio: "16 / 9" }}
                >
                  {circ.imageUrl && (
                    <img src={circ.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "brightness(0.4)" }} />
                  )}
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to top, var(--app-bg) 0%, transparent 60%)" }} />
                  <div className="relative z-10 h-full flex flex-col justify-end p-4">
                    <h3 className="text-sm font-bold uppercase text-white leading-tight">{circ.name}</h3>
                    <p className="text-[11px] text-text-secondary mt-0.5">{circ.locality}</p>
                  </div>
                </Link>
              ))}
            </HorizontalRail>
          </Section>
        </div>

        <div className="pb-16" />
      </div>
    </PageTransition>
  );
}
