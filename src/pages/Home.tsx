import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import ContentRail from "../components/ContentRail";
import PageTransition from "../components/PageTransition";
import { ChevronRight } from "lucide-react";

function SectionHeading({
  eyebrow,
  title,
  actionLabel,
  actionHref,
}: {
  eyebrow?: string;
  title: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex items-end justify-between mb-0">
      <div>
        {eyebrow && <p className="text-[10px] uppercase tracking-widest font-bold mb-1.5" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>{eyebrow}</p>}
        <h2
          className="text-xl md:text-2xl font-bold uppercase text-white tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {title}
        </h2>
      </div>
      {actionLabel && actionHref && (
        <RouterLink
          to={actionHref}
          className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest transition-colors"
          style={{ fontFamily: "var(--font-display)", color: "#A1A1AA" }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#E10600")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#A1A1AA")}
        >
          {actionLabel}
          <ChevronRight className="w-3.5 h-3.5" />
        </RouterLink>
      )}
    </div>
  );
}

const FALLBACK_DRIVER_IMAGE = "https://placehold.co/640x900/111111/ffffff/png?text=DRIVER";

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
        const [
          loadedDrivers, loadedTeams, loadedCircuits, loadedRaces,
          loadedAllResults, loadedSprints,
        ] = await Promise.all([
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
      <>
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ backgroundColor: "#000000" }}
        >
          <p
            className="text-[11px] uppercase tracking-widest font-bold"
            style={{ fontFamily: "var(--font-display)", color: "#A1A1AA" }}
          >
            Loading FOneGrid...
          </p>
        </div>
      </>
    );
  }

  // Standings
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

  // Podium for completed races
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
      <div id="home-view" className="pt-14" style={{ backgroundColor: "#000000" }}>
        {/* Race Centre Hero */}
        {upcomingRace && (() => {
          const circuit = circuits.find((c) => c.id === upcomingRace.circuitId);
          const raceDate = new Date(upcomingRace.date + "T" + (upcomingRace.time || "00:00:00Z"));
          const formattedDate = raceDate.toLocaleDateString("en-US", { month: "long", day: "numeric" });
          return (
            <div className="relative overflow-hidden border-b border-white/5" style={{ minHeight: "70vh", backgroundColor: "#0E1215" }}>
              {/* Circuit background image */}
              {circuit?.imageUrl && (
                <img
                  src={circuit.imageUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ filter: "brightness(0.3) saturate(0.4)" }}
                />
              )}
              {/* Dark gradient overlay */}
              <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(14,18,21,0.6) 0%, rgba(14,18,21,0.9) 50%, #000000 100%)" }} />
              {/* Team color accents */}
              <div className="absolute inset-0 opacity-[0.04]" style={{ background: "linear-gradient(135deg, #E10600 0%, transparent 40%, transparent 60%, #E10600 100%)" }} />
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: "linear-gradient(90deg, transparent 0%, #E10600 50%, transparent 100%)" }} />

              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center text-center" style={{ minHeight: "70vh" }}>
                <p className="text-[10px] uppercase tracking-widest font-bold mb-4" style={{ color: "#E10600", fontFamily: "var(--font-display)" }}>
                  {upcomingRace.status === "upcoming" ? "Next Grand Prix" : "Latest Race"}
                </p>

                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase text-white leading-none mb-3" style={{ fontFamily: "var(--font-display)" }}>
                  {upcomingRace.name}
                </h1>

                <p className="text-sm md:text-base uppercase tracking-wider mb-1" style={{ color: "#A1A1AA" }}>
                  {circuit?.name || upcomingRace.circuitId.replace(/-/g, " ")}
                </p>
                <p className="text-sm font-bold mb-8" style={{ color: "#C4C4C4" }}>
                  {formattedDate}
                </p>

                {/* Countdown */}
                {upcomingRace.status === "upcoming" && (
                  <div className="flex justify-center gap-4 md:gap-8 mb-10">
                    {[
                      { label: "Days", value: countdown.days },
                      { label: "Hours", value: countdown.hours },
                      { label: "Minutes", value: countdown.minutes },
                      { label: "Seconds", value: countdown.seconds },
                    ].map((unit) => (
                      <div key={unit.label} className="text-center">
                        <div className="text-3xl md:text-5xl font-black text-white tabular-nums leading-none" style={{ fontFamily: "var(--font-display)" }}>
                          {String(unit.value).padStart(2, "0")}
                        </div>
                        <div className="text-[9px] uppercase tracking-widest mt-1.5" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center gap-4">
                  <RouterLink
                    to={`/races/${upcomingRace.id}`}
                    className="inline-flex items-center gap-2 px-6 py-3 text-[11px] font-black uppercase tracking-widest transition-all"
                    style={{
                      fontFamily: "var(--font-display)",
                      backgroundColor: "#E10600",
                      color: "#ffffff",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.backgroundColor = "#CC0028";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.backgroundColor = "#E10600";
                    }}
                  >
                    Race Centre
                  </RouterLink>
                  <RouterLink
                    to="/standings"
                    className="inline-flex items-center gap-2 px-6 py-3 text-[11px] font-black uppercase tracking-widest transition-all border"
                    style={{
                      fontFamily: "var(--font-display)",
                      borderColor: "#1C1C1C",
                      color: "#C4C4C4",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "#E10600";
                      (e.currentTarget as HTMLElement).style.color = "#ffffff";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "#1C1C1C";
                      (e.currentTarget as HTMLElement).style.color = "#C4C4C4";
                    }}
                  >
                    Standings
                  </RouterLink>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Championship Battle */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold mb-1.5" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                Formula 1
              </p>
              <h2 className="text-xl md:text-2xl font-bold uppercase text-white tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                Championship Battle
              </h2>
            </div>
            <RouterLink
              to="/standings"
              className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest transition-colors"
              style={{ fontFamily: "var(--font-display)", color: "#A1A1AA" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#E10600")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#A1A1AA")}
            >
              Full Standings
              <ChevronRight className="w-3.5 h-3.5" />
            </RouterLink>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Drivers */}
            <div className="border border-white/5 bg-[#111111] overflow-hidden">
              <div className="px-5 py-3 border-b border-white/5">
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Drivers</p>
              </div>
              {/* Top 3 podium cards */}
              <div className="grid grid-cols-3 gap-px bg-white/5">
                {[1, 0, 2].map((idx) => {
                  const entry = topDrivers[idx];
                  if (!entry) return null;
                  const [driverId, pts] = entry;
                  const driver = drivers.find((d) => d.id === driverId);
                  const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                  const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                  const pos = idx + 1;
                  const posColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                  const driverImage = driver?.imageUrl || driver?.bannerUrl || FALLBACK_DRIVER_IMAGE;
                  const positionLabel = `${pos}${pos === 1 ? "ST" : pos === 2 ? "ND" : "RD"}`;
                  return (
                    <RouterLink
                      key={driverId}
                      to={`/drivers/${driverId}`}
                      className="group relative aspect-[0.82] overflow-hidden border-0 min-h-[240px] sm:min-h-[300px]"
                      style={{
                        background: team?.colorCode
                          ? `linear-gradient(180deg, color-mix(in srgb, ${team.colorCode} 84%, #000 16%) 0%, #050505 100%)`
                          : "#111820",
                      }}
                    >
                      {driverImage && (
                        <img
                          src={driverImage}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          style={{ filter: "brightness(0.94) contrast(1.05)" }}
                        />
                      )}
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.1) 35%, rgba(0,0,0,0.82) 100%)",
                        }}
                      />
                      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
                        <span
                          className="rounded-none bg-black/25 px-2 py-1 text-[8px] font-black uppercase tracking-[0.24em] text-white/85"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {positionLabel}
                        </span>
                        <span
                          className="text-sm font-black leading-none"
                          style={{ color: posColors[idx], fontFamily: "var(--font-display)" }}
                        >
                          {pos}
                        </span>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 p-2.5">
                        <div className="mb-1.5 flex items-center gap-2">
                          {team?.logoUrl && <img src={team.logoUrl} alt="" className="h-3.5 w-3.5 object-contain" />}
                          <span
                            className="text-[9px] font-black uppercase tracking-[0.22em]"
                            style={{ color: team?.colorCode || "#E10600", fontFamily: "var(--font-display)" }}
                          >
                            {driver?.code || driverId}
                          </span>
                        </div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/75" style={{ fontFamily: "var(--font-display)" }}>
                          {team?.name || "Unknown team"}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <p className="text-[9px] font-black uppercase tracking-[0.14em] text-white/70" style={{ fontFamily: "var(--font-display)" }}>
                            {pts} PTS
                          </p>
                          <div
                            className="h-1 flex-1 ml-2.5 overflow-hidden rounded-none bg-white/10"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full"
                              style={{
                                width: `${Math.min(100, Math.max(18, (pts / Math.max(topDrivers[0]?.[1] || pts || 1, 1)) * 100))}%`,
                                backgroundColor: team?.colorCode || "#E10600",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </RouterLink>
                  );
                })}
              </div>
              {/* P4-P10 compact list */}
              <div className="divide-y divide-white/[0.03]">
                {topDrivers.slice(3).map(([driverId, pts], i) => {
                  const driver = drivers.find((d) => d.id === driverId);
                  const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                  const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                  const pos = i + 4;
                  return (
                    <RouterLink
                      key={driverId}
                      to={`/drivers/${driverId}`}
                      className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-white/[0.02] group"
                    >
                      <span className="text-[11px] font-black tabular-nums w-5 shrink-0 text-center" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>{pos}</span>
                      {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                      <span className="text-[12px] font-bold uppercase text-white truncate flex-1 min-w-0 group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                        {driver?.familyName || driverId}
                      </span>
                      <span className="text-[11px] font-mono text-[#A1A1AA] shrink-0">{pts}</span>
                    </RouterLink>
                  );
                })}
              </div>
            </div>

            {/* Constructors */}
            <div className="border border-white/5 bg-[#111111] overflow-hidden">
              <div className="px-5 py-3 border-b border-white/5">
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Constructors</p>
              </div>
              {/* Top 3 podium cards */}
              <div className="grid grid-cols-3 gap-px bg-white/5">
                {[1, 0, 2].map((idx) => {
                  const entry = topConstructors[idx];
                  if (!entry) return null;
                  const [constructorId, pts] = entry;
                  const team = constructors.find((c) => c.id === constructorId);
                  const pos = idx + 1;
                  const posColors = ["#fbbf24", "#C4C4C4", "#cd7f32"];
                  return (
                    <RouterLink
                      key={constructorId}
                      to={`/teams/${constructorId}`}
                      className="group relative overflow-hidden border-0 flex flex-col items-center justify-end min-h-[160px]"
                      style={{ backgroundColor: "#111820" }}
                    >
                      {team?.imageUrl && (
                        <img src={team.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" style={{ filter: "brightness(0.4)" }} />
                      )}
                      <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9) 20%, transparent 60%)" }} />
                      <div className="absolute top-2 left-2 text-lg font-black leading-none" style={{ color: posColors[idx], fontFamily: "var(--font-display)" }}>P{pos}</div>
                      <div className="relative z-10 p-3 text-center">
                        {team?.logoUrl && <img src={team.logoUrl} alt="" className="h-6 mx-auto mb-1 object-contain" />}
                        <p className="text-sm font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{team?.name || constructorId}</p>
                        <p className="text-[11px] font-mono text-[#A1A1AA] mt-0.5">{pts} pts</p>
                      </div>
                    </RouterLink>
                  );
                })}
              </div>
              {/* P4-P10 compact list */}
              <div className="divide-y divide-white/[0.03]">
                {topConstructors.slice(3).map(([constructorId, pts], i) => {
                  const team = constructors.find((c) => c.id === constructorId);
                  const pos = i + 4;
                  return (
                    <RouterLink
                      key={constructorId}
                      to={`/teams/${constructorId}`}
                      className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-white/[0.02] group"
                    >
                      <span className="text-[11px] font-black tabular-nums w-5 shrink-0 text-center" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>{pos}</span>
                      {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                      <span className="text-[12px] font-bold uppercase text-white truncate flex-1 min-w-0 group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                        {team?.name || constructorId}
                      </span>
                      <span className="text-[11px] font-mono text-[#A1A1AA] shrink-0">{pts}</span>
                    </RouterLink>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Latest Race Results */}
        {(() => {
          const completed = races.filter((r) => r.status === "completed" && r.season === latestYear).sort((a, b) => b.round - a.round);
          const latestRace = completed[0];
          if (!latestRace) return null;
          const raceResults = allResults.filter((r) => r.raceId === latestRace.id).sort((a, b) => a.position - b.position);
          const winner = raceResults.find((r) => r.position === 1);
          const winnerDriver = winner ? drivers.find((d) => d.id === winner.driverId) : null;
          const winnerTeam = winner ? constructors.find((c) => c.id === winner.constructorId) : null;
          const podium = raceResults.filter((r) => r.position >= 2 && r.position <= 3);
          const fastestLapResult = raceResults.find((r) => r.fastestLapRank === 1);
          const fastestLapDriver = fastestLapResult ? drivers.find((d) => d.id === fastestLapResult.driverId) : null;
          const fastestLapTeam = fastestLapResult ? constructors.find((c) => c.id === fastestLapResult.constructorId) : null;
          const circuit = circuits.find((c) => c.id === latestRace.circuitId);
          const raceDate = new Date(latestRace.date);
          const formattedDate = raceDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
          return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <div className="flex items-end justify-between mb-6">
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold mb-1.5" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                    Formula 1
                  </p>
                  <h2 className="text-xl md:text-2xl font-bold uppercase text-white tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                    Latest Race Results
                  </h2>
                </div>
                <RouterLink
                  to={`/races/${latestRace.id}`}
                  className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest transition-colors"
                  style={{ fontFamily: "var(--font-display)", color: "#A1A1AA" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#E10600")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#A1A1AA")}
                >
                  Race Centre
                  <ChevronRight className="w-3.5 h-3.5" />
                </RouterLink>
              </div>

              <div className="border border-white/5 bg-[#111111] overflow-hidden">
                {/* Header */}
                <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-sm font-black uppercase text-white" style={{ fontFamily: "var(--font-display)" }}>
                      {latestRace.name}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA] mt-0.5">
                      {circuit?.name || latestRace.circuitId.replace(/-/g, " ")} &middot; {formattedDate}
                    </p>
                  </div>
                  <span className="text-[9px] font-mono text-[#A1A1AA]">R{latestRace.round}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/5">
                  {/* Winner panel */}
                  <div className="bg-[#111111] p-5 flex flex-col justify-center">
                    <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3" style={{ fontFamily: "var(--font-display)" }}>
                      Winner
                    </p>
                    <div className="flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          {winnerTeam?.logoUrl && (
                            <img src={winnerTeam.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
                          )}
                          <span className="text-[9px] font-bold uppercase tracking-widest truncate" style={{ color: winnerTeam?.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>
                            {winnerTeam?.name || "—"}
                          </span>
                        </div>
                        <p className="text-lg font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                          {winnerDriver?.familyName || winner?.driverId || "—"}
                        </p>
                        <p className="text-[10px] font-mono text-[#A1A1AA] mt-0.5">
                          {winner?.time || winner?.status || "—"}
                        </p>
                      </div>
                      <div className="shrink-0 text-center">
                        <p className="text-2xl font-black text-[#fbbf24]" style={{ fontFamily: "var(--font-display)" }}>P1</p>
                        <p className="text-[9px] font-mono text-[#A1A1AA]">+{winner?.points || 0} pts</p>
                      </div>
                    </div>
                  </div>

                  {/* Podium + Fastest Lap grid */}
                  <div className="grid grid-cols-2 gap-px bg-white/5">
                    {/* Podium */}
                    <div className="bg-[#111111] p-4">
                      <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3" style={{ fontFamily: "var(--font-display)" }}>
                        Podium
                      </p>
                      <div className="space-y-2.5">
                        {podium.length > 0 ? podium.map((pRes) => {
                          const pDriver = drivers.find((d) => d.id === pRes.driverId);
                          const pTeam = constructors.find((c) => c.id === pRes.constructorId);
                          const posLabel = pRes.position === 2 ? "P2" : "P3";
                          const posColor = pRes.position === 2 ? "#C4C4C4" : "#cd7f32";
                          return (
                            <RouterLink key={pRes.id} to={`/drivers/${pRes.driverId}`} className="flex items-center gap-2 group">
                              <span className="text-[10px] font-black tabular-nums shrink-0" style={{ color: posColor, fontFamily: "var(--font-display)" }}>{posLabel}</span>
                              {pTeam?.logoUrl && <img src={pTeam.logoUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />}
                              <span className="text-[11px] font-bold uppercase text-white truncate group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                {pDriver?.familyName || pRes.driverId}
                              </span>
                              <span className="text-[9px] font-mono text-[#A1A1AA] ml-auto shrink-0">+{pRes.points}</span>
                            </RouterLink>
                          );
                        }) : (
                          <p className="text-[10px] text-[#A1A1AA]">No podium data</p>
                        )}
                      </div>
                    </div>

                    {/* Fastest Lap */}
                    <div className="bg-[#111111] p-4 flex flex-col justify-center">
                      <p className="text-[8px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-3" style={{ fontFamily: "var(--font-display)" }}>
                        Fastest Lap
                      </p>
                      {fastestLapResult ? (
                        <div className="flex items-center gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {fastestLapTeam?.logoUrl && (
                                <img src={fastestLapTeam.logoUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                              )}
                              <span className="text-[9px] font-bold uppercase tracking-widest truncate" style={{ color: fastestLapTeam?.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>
                                {fastestLapTeam?.name || "—"}
                              </span>
                            </div>
                            <p className="text-sm font-black uppercase text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                              {fastestLapDriver?.familyName || fastestLapResult.driverId}
                            </p>
                            <p className="text-[10px] font-mono text-[#E10600] font-bold mt-0.5">
                              {fastestLapResult.fastestLapTime || "—"}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[10px] text-[#A1A1AA]">N/A</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Content rails */}
        <ContentRail
          eyebrow="Formula 1"
          title="Constructors"
          subtitle="Engineering dynasties defining the sport"
        >
          {constructors.map((c) => {
            const color = c.colorCode || "#E10600";
            return (
              <RouterLink
                key={c.id}
                to={`/teams/${c.id}`}
                className="content-rail-item flex-none w-64 md:w-72 group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                style={{
                  backgroundColor: "#2A2B33",
                  aspectRatio: "1.4 / 1",
                  border: "1px solid rgba(255,255,255,0.06)",
                  backdropFilter: "blur(8px)",
                  WebkitBackdropFilter: "blur(8px)",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "translateY(-4px)";
                  el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                  el.style.borderColor = "rgba(255,255,255,0.15)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.transform = "translateY(0)";
                  el.style.boxShadow = "none";
                  el.style.borderColor = "rgba(255,255,255,0.06)";
                }}
              >
                {/* Left team color strip */}
                <div className="absolute left-0 top-0 bottom-0 z-20" style={{ width: "4px", backgroundColor: color }} />

                <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-30"
                    style={{
                      backgroundImage: `
                        repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                        repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                      `,
                    }}
                  />
                </div>

                <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                  <div className="flex items-start gap-3">
                    {c.logoUrl && (
                      <img src={c.logoUrl} alt={c.name} className="w-10 h-10 lg:w-12 lg:h-12 object-contain shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm lg:text-base font-black uppercase text-white leading-tight truncate" style={{ fontFamily: "var(--font-display)" }}>
                        {c.name}
                      </h3>
                      <p className="text-[10px] lg:text-xs mt-0.5 truncate" style={{ color: "#A1A1AA" }}>
                        {c.nationalityImageUrl && (
                          <img src={c.nationalityImageUrl} alt="" className="w-4 h-3 object-contain inline-block align-middle mr-1" />
                        )}
                        {c.nationality}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: "Pts", value: c.points },
                      { label: "Wins", value: c.wins },
                      { label: "Titles", value: c.championships },
                    ].map(({ label, value }) => (
                      <div key={label} className="text-center">
                        <p className="text-[9px] uppercase tracking-wider" style={{ color: "#71717A", fontFamily: "var(--font-display)" }}>
                          {label}
                        </p>
                        <p className="text-sm lg:text-base font-black tabular-nums text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {c.bannerUrl && (
                  <div className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-40" style={{ width: "50%" }}>
                    <img
                      src={c.bannerUrl}
                      alt=""
                      className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                      style={{
                        objectFit: "cover",
                        objectPosition: "right center",
                        maskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                        WebkitMaskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                      }}
                      loading="lazy"
                    />
                  </div>
                )}
              </RouterLink>
            );
          })}
        </ContentRail>

        <div className="border-b border-white/5" />

        {/* Upcoming Races */}
        {races.filter((rc) => rc.season === latestYear && rc.status === "upcoming").length > 0 && (
          <>
            <ContentRail
              eyebrow="Race Calendar"
              title="Upcoming Races"
              subtitle="Next Grands Prix on the calendar"
            >
              {races.filter((rc) => rc.season === latestYear && rc.status === "upcoming").sort((a, b) => a.round - b.round).map((rc) => {
                const circuit = circuits.find((ci) => ci.id === rc.circuitId);
                const formattedDate = new Date(rc.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                return (
                  <RouterLink
                    key={rc.id}
                    to={`/races/${rc.id}`}
                    className="content-rail-item flex-none w-64 md:w-72 group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                    style={{
                      backgroundColor: "#2A2B33",
                      aspectRatio: "1 / 1.15",
                      border: "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(8px)",
                      WebkitBackdropFilter: "blur(8px)",
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-4px)";
                      el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                      el.style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.boxShadow = "none";
                      el.style.borderColor = "rgba(255,255,255,0.06)";
                    }}
                  >
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage: `
                            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                          `,
                        }}
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      <div className="max-w-[70%]">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5"
                            style={{ fontFamily: "var(--font-display)", backgroundColor: "#E10600", color: "#ffffff", borderRadius: "4px" }}
                          >
                            R{rc.round}
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#22c55e", fontFamily: "var(--font-display)" }}>
                            ● Upcoming
                          </span>
                        </div>
                        <span className="text-[10px] font-medium" style={{ color: "#A1A1AA" }}>{formattedDate}</span>
                      </div>
                      <div className="max-w-[70%]">
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-2">{rc.name}</span>
                          {circuit && (
                            <span className="block text-[10px] md:text-xs mt-0.5 truncate" style={{ color: "#A1A1AA" }}>{circuit.locality}, {circuit.country}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {circuit?.imageUrl && (
                      <div className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-40" style={{ width: "50%" }}>
                        <img src={circuit.imageUrl} alt="" className="h-full w-full transition-transform duration-250 group-hover:scale-105" style={{ objectFit: "cover", objectPosition: "right center", maskImage: "linear-gradient(to left, black 40%, transparent 100%)", WebkitMaskImage: "linear-gradient(to left, black 40%, transparent 100%)" }} loading="lazy" />
                      </div>
                    )}
                  </RouterLink>
                );
              })}
            </ContentRail>
            <div className="border-b border-white/5" />
          </>
        )}

        {/* Completed Races */}
        {races.filter((rc) => rc.season === latestYear && rc.status === "completed").length > 0 && (
          <>
            <ContentRail
              eyebrow="Race Calendar"
              title="Completed Races"
              subtitle="Season so far"
            >
              {races.filter((rc) => rc.season === latestYear && rc.status === "completed").sort((a, b) => b.round - a.round).map((rc) => {
                const circuit = circuits.find((ci) => ci.id === rc.circuitId);
                const formattedDate = new Date(rc.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                const podium = racePodiums[rc.id] || [];
                return (
                  <RouterLink
                    key={rc.id}
                    to={`/races/${rc.id}`}
                    className="content-rail-item flex-none w-64 md:w-72 group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                    style={{
                      backgroundColor: "#2A2B33",
                      aspectRatio: "1 / 1.15",
                      border: "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(8px)",
                      WebkitBackdropFilter: "blur(8px)",
                      opacity: 0.55,
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-4px)";
                      el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                      el.style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.boxShadow = "none";
                      el.style.borderColor = "rgba(255,255,255,0.06)";
                    }}
                  >
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage: `
                            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                          `,
                        }}
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      <div className="max-w-[70%]">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="text-[10px] font-black uppercase tracking-widest px-1.5 py-0.5"
                            style={{ fontFamily: "var(--font-display)", backgroundColor: "#E10600", color: "#ffffff", borderRadius: "4px" }}
                          >
                            R{rc.round}
                          </span>
                        </div>
                        <span className="text-[10px] font-medium" style={{ color: "#A1A1AA" }}>{formattedDate}</span>
                      </div>
                      <div>
                        <div className="max-w-[70%] mb-2">
                          <div style={{ fontFamily: "var(--font-display)" }}>
                            <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-2">{rc.name}</span>
                            {circuit && (
                              <span className="block text-[10px] md:text-xs mt-0.5 truncate" style={{ color: "#A1A1AA" }}>{circuit.locality}, {circuit.country}</span>
                            )}
                          </div>
                        </div>
                        {podium.length > 0 && (
                          <div className="border-t border-white/10 pt-2">
                            {podium.map((entry: { code: string; teamLogo?: string }, i: number) => {
                              const podiumColors = ["#fbbf24", "#A1A1AA", "#cd7f32"];
                              return (
                                <div key={i} className="flex items-center gap-1.5 py-0.5">
                                  <span className="text-[10px] font-black tabular-nums w-4 shrink-0 leading-none" style={{ fontFamily: "var(--font-display)", color: podiumColors[i] }}>{i + 1}</span>
                                  {entry.teamLogo && <img src={entry.teamLogo} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />}
                                  <span className="text-[11px] font-bold uppercase text-white tracking-wider truncate" style={{ fontFamily: "var(--font-display)" }}>{entry.code}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    {circuit?.imageUrl && (
                      <div className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-40" style={{ width: "50%" }}>
                        <img src={circuit.imageUrl} alt="" className="h-full w-full transition-transform duration-250 group-hover:scale-105" style={{ objectFit: "cover", objectPosition: "right center", maskImage: "linear-gradient(to left, black 40%, transparent 100%)", WebkitMaskImage: "linear-gradient(to left, black 40%, transparent 100%)", filter: "grayscale(0.6)" }} loading="lazy" />
                      </div>
                    )}
                  </RouterLink>
                );
              })}
            </ContentRail>
            <div className="border-b border-white/5" />
          </>
        )}

        {/* Season Statistics */}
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
            { label: "Most Wins", entry: topWins, icon: "🏆" },
            { label: "Most Poles", entry: topPoles, icon: "⚡" },
            { label: "Most Podiums", entry: topPodiums, icon: "🥇" },
            { label: "Most Fastest Laps", entry: topFastestLaps, icon: "⏱" },
          ];

          return (
            <ContentRail
              eyebrow="Formula 1"
              title={`${latestYear} Season Statistics`}
              subtitle="Season leaders across key metrics"
            >
              {statEntries.map((stat) => {
                const [driverId, count] = stat.entry || ["—", 0];
                const driver = drivers.find((d) => d.id === driverId);
                const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                return (
                  <div
                    key={stat.label}
                    className="content-rail-item flex-none w-64 md:w-72 group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                    style={{
                      backgroundColor: "#2A2B33",
                      aspectRatio: "1.4 / 1",
                      border: "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(8px)",
                      WebkitBackdropFilter: "blur(8px)",
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-4px)";
                      el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                      el.style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.boxShadow = "none";
                      el.style.borderColor = "rgba(255,255,255,0.06)";
                    }}
                  >
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage: `
                            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                          `,
                        }}
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      {/* Top: Stat label */}
                      <div className="max-w-[60%]">
                        <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                          {stat.icon} {stat.label}
                        </p>
                      </div>
                      {/* Bottom: Driver info + count */}
                      {driver ? (
                        <div className="max-w-[60%]">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            {team?.logoUrl && <img src={team.logoUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />}
                            <span className="text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                              {team?.name || "—"}
                            </span>
                          </div>
                          <p className="text-sm md:text-base lg:text-lg font-black uppercase text-white leading-tight truncate" style={{ fontFamily: "var(--font-display)" }}>
                            {driver.familyName}
                          </p>
                          <p className="text-2xl font-black tabular-nums text-white mt-1" style={{ fontFamily: "var(--font-display)" }}>
                            {count}
                          </p>
                          <p className="text-[9px] mt-0.5" style={{ color: "#A1A1AA" }}>
                            {count === 1 ? stat.label.replace("Most ", "").slice(0, -1) : stat.label.replace("Most ", "")}
                          </p>
                        </div>
                      ) : (
                        <div className="max-w-[60%]">
                          <p className="text-sm" style={{ color: "#A1A1AA" }}>No data</p>
                        </div>
                      )}
                    </div>
                    {/* Driver image - right side */}
                    {driver?.imageUrl && (
                      <div className="absolute bottom-0 right-0 h-full z-10 pointer-events-none" style={{ width: "55%" }}>
                        <img
                          src={driver.imageUrl}
                          alt=""
                          className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                          style={{
                            objectFit: "contain",
                            objectPosition: "right bottom",
                          }}
                          loading="lazy"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </ContentRail>
          );
        })()}

        {/* On This Day In F1 */}
        {(() => {
          const today = new Date();
          const todayMMDD = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
          const historicRaces = races
            .filter((r) => {
              const dateParts = r.date.split("-");
              return `${dateParts[1]}-${dateParts[2]}` === todayMMDD;
            })
            .sort((a, b) => b.season - a.season);

          if (historicRaces.length === 0) return null;

          return (
            <ContentRail
              eyebrow="History"
              title="On This Day In F1"
              subtitle={`${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" })} through the years`}
            >
              {historicRaces.map((race) => {
                const winner = allResults.find((r) => r.raceId === race.id && r.position === 1);
                const winnerDriver = winner ? drivers.find((d) => d.id === winner.driverId) : null;
                const winnerTeam = winner ? constructors.find((c) => c.id === winner.constructorId) : null;
                const circuit = circuits.find((c) => c.id === race.circuitId);
                const raceYear = race.date.split("-")[0];
                const formattedDate = new Date(race.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
                return (
                  <div
                    key={race.id}
                    className="content-rail-item flex-none w-64 md:w-72 group block overflow-hidden border transition-colors duration-150"
                    style={{ borderColor: "#1C1C1C", borderRadius: 0, backgroundColor: "#111111" }}
                  >
                    <div className="relative h-32 overflow-hidden" style={{ backgroundColor: "#000" }}>
                      {circuit?.imageUrl ? (
                        <img src={circuit.imageUrl} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" style={{ filter: "brightness(0.4) sepia(0.3)" }} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl font-black text-white/10">🏁</div>
                      )}
                      <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.9) 15%, transparent 60%)" }} />
                      <div className="absolute top-3 left-3">
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5" style={{ fontFamily: "var(--font-display)", backgroundColor: "#E10600", color: "#fff", borderRadius: 0 }}>
                          {raceYear}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: "#E10600", fontFamily: "var(--font-display)" }}>
                        {formattedDate}
                      </p>
                      <p className="text-sm font-black uppercase text-white leading-tight mb-2" style={{ fontFamily: "var(--font-display)" }}>
                        {race.name}
                      </p>
                      {winnerDriver && (
                        <div className="flex items-center gap-2 mt-2 pt-2" style={{ borderTop: "1px solid #1C1C1C" }}>
                          <div className="shrink-0 w-8 h-8 overflow-hidden bg-[#111820]">
                            {winnerDriver.imageUrl ? (
                              <img src={winnerDriver.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] font-black text-white/20">{winnerDriver.code}</div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              {winnerTeam?.logoUrl && <img src={winnerTeam.logoUrl} alt="" className="w-3 h-3 object-contain" />}
                              <span className="text-[8px] font-bold uppercase tracking-widest truncate" style={{ color: winnerTeam?.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>
                                {winnerTeam?.name || "—"}
                              </span>
                            </div>
                            <p className="text-[11px] font-bold uppercase text-white truncate group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                              {winnerDriver.familyName} Wins
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </ContentRail>
          );
        })()}

        <ContentRail
          eyebrow="Tracks"
          title="F1 Circuits"
          subtitle="Host tracks for the Formula 1 World Championship"
        >
          {circuits.map((circ) => (
            <RouterLink
              key={circ.id}
              to={`/circuits/${circ.id}`}
              className="content-rail-item flex-none w-64 md:w-72 group relative block rounded-[20px] overflow-hidden transition-all duration-250"
              style={{
                backgroundColor: "#2A2B33",
                aspectRatio: "1.4 / 1",
                border: "1px solid rgba(255,255,255,0.06)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.transform = "translateY(-4px)";
                el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                el.style.borderColor = "rgba(255,255,255,0.15)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.transform = "translateY(0)";
                el.style.boxShadow = "none";
                el.style.borderColor = "rgba(255,255,255,0.06)";
              }}
            >
              <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: `
                      repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                      repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                    `,
                  }}
                />
              </div>
              <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                <div className="max-w-[75%]">
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-3">
                      {circ.name}
                    </span>
                    <span className="block text-[10px] md:text-xs mt-0.5 truncate" style={{ color: "#A1A1AA" }}>
                      {circ.locality}
                    </span>
                  </div>
                </div>
              </div>
              {circ.imageUrl && (
                <div
                  className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-50"
                  style={{ width: "50%" }}
                >
                  <img
                    src={circ.imageUrl}
                    alt=""
                    className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                    style={{
                      objectFit: "cover",
                      objectPosition: "right center",
                      maskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                      WebkitMaskImage: "linear-gradient(to left, black 40%, transparent 100%)",
                    }}
                    loading="lazy"
                  />
                </div>
              )}
            </RouterLink>
          ))}
        </ContentRail>

        <div className="pb-12" />
      </div>
    </PageTransition>
  );
}
