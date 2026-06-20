import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult, HeroBanner } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import HeroSection from "../components/HeroSection";
import ContentRail from "../components/ContentRail";
import DriverCard from "../components/DriverCard";
import TeamCard from "../components/TeamCard";
import RaceCard from "../components/RaceCard";
import CircuitCard from "../components/CircuitCard";
import LoadingBar from "../components/LoadingBar";
import PageTransition from "../components/PageTransition";
import { ChevronRight, Trophy, Layers } from "lucide-react";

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
        {eyebrow && <p className="text-[10px] uppercase tracking-widest font-bold mb-1.5" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>{eyebrow}</p>}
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
          style={{ fontFamily: "var(--font-display)", color: "#8899a6" }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#E8002D")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#8899a6")}
        >
          {actionLabel}
          <ChevronRight className="w-3.5 h-3.5" />
        </RouterLink>
      )}
    </div>
  );
}

export default function Home() {
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [upcomingRace, setUpcomingRace] = useState<Race | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHomeData() {
      try {
        setLoading(true);
        const [
          loadedBanners, loadedDrivers, loadedTeams, loadedCircuits, loadedRaces,
          loadedAllResults, loadedSprints,
        ] = await Promise.all([
          db.getHeroBanners(),
          db.getDrivers(),
          db.getConstructors(),
          db.getCircuits(),
          db.getRaces(),
          db.getResults(),
          db.getSprintResults(),
        ]);

        setBanners(loadedBanners.filter((b) => b.isActive));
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

  if (loading) {
    return (
      <>
        <LoadingBar />
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ backgroundColor: "#14181C" }}
        >
          <p
            className="text-[11px] uppercase tracking-widest font-bold"
            style={{ fontFamily: "var(--font-display)", color: "#8899a6" }}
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

  return (
    <PageTransition>
      <div id="home-view" style={{ backgroundColor: "#14181C" }}>
        {/* Hero */}
        <HeroSection banners={banners} nextRace={upcomingRace} />

        {/* Standings strips */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Driver Standings */}
            <div>
              <SectionHeading
                eyebrow="Formula 1"
                title={`${latestYear} Driver Standings`}
                actionLabel="Full Standings"
                actionHref="/standings"
              />
              <div className="border-b border-white/5 my-4" />
              <div>
                {topDrivers.map(([driverId, pts], i) => {
                  const driver = drivers.find((d) => d.id === driverId);
                  const teamId = driver ? getDriverConstructorId(driver.id, allResults, races) : null;
                  const team = teamId ? constructors.find((c) => c.id === teamId) : null;
                  return (
                    <motion.div
                      key={driverId}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.03 }}
                    >
                      <RouterLink
                        to={`/drivers/${driverId}`}
                        className="flex items-center gap-4 px-4 py-3 border-b border-white/5 transition-colors group"
                        style={{
                          borderLeft: i === 0 ? "3px solid #E8002D" : "3px solid transparent",
                          backgroundColor: i % 2 === 0 ? "transparent" : "#1A1C23",
                        }}
                        onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.backgroundColor = "#1A1C23")}
                        onMouseLeave={(e) =>
                          ((e.currentTarget as HTMLElement).style.backgroundColor = i % 2 === 0 ? "transparent" : "#1A1C23")
                        }
                      >
                        <span
                          className="w-6 text-right text-[11px] font-black tabular-nums shrink-0"
                          style={{
                            fontFamily: "var(--font-display)",
                            color: i === 0 ? "#E8002D" : "#8899a6",
                          }}
                        >
                          {i + 1}
                        </span>
                        {/* Team color dot */}
                        <div
                          className="w-1.5 h-6 shrink-0"
                          style={{ backgroundColor: team?.colorCode || "#38383F", borderRadius: 0 }}
                        />
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[12px] font-bold uppercase text-white truncate transition-colors group-hover:text-[#E8002D]"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {driver ? `${driver.givenName} ${driver.familyName}` : driverId}
                          </p>
                          <p className="text-[10px]" style={{ color: "#8899a6" }}>
                            {team?.name || "\u2014"}
                          </p>
                        </div>
                        <span
                          className="text-sm font-black tabular-nums text-white shrink-0"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {pts}
                          <span className="text-[9px] font-normal ml-0.5" style={{ color: "#8899a6" }}>pts</span>
                        </span>
                      </RouterLink>
                    </motion.div>
                  );
                })}
                {topDrivers.length === 0 && (
                  <p className="text-[12px] py-8 text-center" style={{ color: "#8899a6" }}>
                    No standings data available.
                  </p>
                )}
              </div>
            </div>

            {/* Constructor Standings */}
            <div>
              <SectionHeading
                eyebrow="Formula 1"
                title={`${latestYear} Constructor Standings`}
                actionLabel="Full Standings"
                actionHref="/standings"
              />
              <div className="border-b border-white/5 my-4" />
              <div>
                {topConstructors.map(([constructorId, pts], i) => {
                  const team = constructors.find((c) => c.id === constructorId);
                  return (
                    <motion.div
                      key={constructorId}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.03 }}
                    >
                      <RouterLink
                        to={`/teams/${constructorId}`}
                        className="flex items-center gap-4 px-4 py-3 border-b border-white/5 transition-colors group"
                        style={{
                          borderLeft: i === 0 ? "3px solid #E8002D" : "3px solid transparent",
                          backgroundColor: i % 2 === 0 ? "transparent" : "#1A1C23",
                        }}
                        onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.backgroundColor = "#1A1C23")}
                        onMouseLeave={(e) =>
                          ((e.currentTarget as HTMLElement).style.backgroundColor = i % 2 === 0 ? "transparent" : "#1A1C23")
                        }
                      >
                        <span
                          className="w-6 text-right text-[11px] font-black tabular-nums shrink-0"
                          style={{
                            fontFamily: "var(--font-display)",
                            color: i === 0 ? "#E8002D" : "#8899a6",
                          }}
                        >
                          {i + 1}
                        </span>
                        <div
                          className="w-1.5 h-6 shrink-0"
                          style={{ backgroundColor: team?.colorCode || "#38383F", borderRadius: 0 }}
                        />
                        {team?.logoUrl ? (
                          <div className="w-7 h-7 shrink-0 flex items-center justify-center">
                            <img src={team.logoUrl} alt={team.name} className="w-full h-full object-contain" />
                          </div>
                        ) : null}
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[12px] font-bold uppercase text-white truncate transition-colors group-hover:text-[#E8002D]"
                            style={{ fontFamily: "var(--font-display)" }}
                          >
                            {team?.name || constructorId}
                          </p>
                          <p className="text-[10px]" style={{ color: "#8899a6" }}>
                            {team?.nationality || "\u2014"}
                          </p>
                        </div>
                        <span
                          className="text-sm font-black tabular-nums text-white shrink-0"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {pts}
                          <span className="text-[9px] font-normal ml-0.5" style={{ color: "#8899a6" }}>pts</span>
                        </span>
                      </RouterLink>
                    </motion.div>
                  );
                })}
                {topConstructors.length === 0 && (
                  <p className="text-[12px] py-8 text-center" style={{ color: "#8899a6" }}>
                    No standings data available.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content rails */}
        <ContentRail
          eyebrow="Formula 1"
          title="Featured Drivers"
          subtitle="Championship contenders on the grid"
        >
          {drivers.filter((d) => d.featured).map((driver) => {
            const teamId = getDriverConstructorId(driver.id, allResults, races);
            const team = constructors.find((c) => c.id === teamId);
            return (
              <DriverCard
                key={driver.id}
                driver={driver}
                teamColor={team?.colorCode}
                teamName={team?.name}
              />
            );
          })}
        </ContentRail>

        <div className="border-b border-white/5" />

        <ContentRail
          eyebrow="Formula 1"
          title="Constructors"
          subtitle="Engineering dynasties defining the sport"
        >
          {constructors.map((c) => (
            <TeamCard key={c.id} constructor={c} />
          ))}
        </ContentRail>

        <div className="border-b border-white/5" />

        <ContentRail
          eyebrow="Race Calendar"
          title="Grand Prix Schedule"
          subtitle="Official Formula 1 race calendar"
        >
          {races.map((rc) => {
            const circuit = circuits.find((ci) => ci.id === rc.circuitId);
            return <RaceCard key={rc.id} race={rc} circuit={circuit} />;
          })}
        </ContentRail>

        <div className="border-b border-white/5" />

        <ContentRail
          eyebrow="Tracks"
          title="F1 Circuits"
          subtitle="Host tracks for the Formula 1 World Championship"
        >
          {circuits.map((circ) => (
            <CircuitCard key={circ.id} circuit={circ} />
          ))}
        </ContentRail>

        <div className="pb-12" />
      </div>
    </PageTransition>
  );
}
