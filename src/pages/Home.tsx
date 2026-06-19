import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult, HeroBanner } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import HeroSection from "../components/HeroSection";
import ContentRail from "../components/ContentRail";
import DriverCard from "../components/DriverCard";
import TeamCard from "../components/TeamCard";
import RaceCard from "../components/RaceCard";
import CircuitCard from "../components/CircuitCard";
import { Award, Calendar, ChevronRight, Trophy, Zap, RefreshCw, Layers } from "lucide-react";

export default function Home() {
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [allResults, setAllResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [recentResults, setRecentResults] = useState<{ race: Race; podium: { driver: Driver; result: RaceResult; constructor: Constructor }[] } | null>(null);
  const [upcomingRace, setUpcomingRace] = useState<Race | null>(null);
  const [upcomingCircuit, setUpcomingCircuit] = useState<Circuit | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHomeData() {
      try {
        setLoading(true);
        const [loadedBanners, loadedDrivers, loadedTeams, loadedCircuits, loadedRaces, loadedAllResults, loadedSprints] = await Promise.all([
          db.getHeroBanners(),
          db.getDrivers(),
          db.getConstructors(),
          db.getCircuits(),
          db.getRaces(),
          db.getResults(),
          db.getSprintResults()
        ]);

        setBanners(loadedBanners.filter((b) => b.isActive));
        setDrivers(loadedDrivers);
        setConstructors(loadedTeams);
        setCircuits(loadedCircuits);
        setRaces(loadedRaces);
        setAllResults(loadedAllResults);
        setSprintResults(loadedSprints);

        // Find closest upcoming race
        const now = new Date();
        const upcoming = loadedRaces
          .filter((r) => r.status === "upcoming")
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];

        if (upcoming) {
          setUpcomingRace(upcoming);
          const relatedCircuit = loadedCircuits.find((c) => c.id === upcoming.circuitId);
          if (relatedCircuit) setUpcomingCircuit(relatedCircuit);
        } else {
          // If all completed, just show last round
          const lastRound = [...loadedRaces].sort((a,b) => b.round - a.round)[0];
          setUpcomingRace(lastRound || null);
        }

        // Find last completed race (latest year's latest round)
        const completedRaces = loadedRaces
          .filter((r) => r.status === "completed")
          .sort((a, b) => b.season - a.season || b.round - a.round);

        if (completedRaces.length > 0) {
          const lastCompleted = completedRaces[0];
          const resultsForLatest = loadedAllResults
            .filter((res) => res.raceId === lastCompleted.id)
            .sort((a, b) => a.position - b.position);

          const podiumItems = resultsForLatest.slice(0, 3).map((res) => {
            const foundDriver = loadedDrivers.find((d) => d.id === res.driverId);
            const foundTeam = loadedTeams.find((c) => c.id === res.constructorId);
            return {
              driver: foundDriver || null,
              result: res,
              constructor: foundTeam || null
            };
          }).filter(item => item.driver !== null && item.constructor !== null);

          setRecentResults({
            race: lastCompleted,
            podium: podiumItems as any[]
          });
        }
      } catch (err) {
        console.error("Error loading homepage datasets:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchHomeData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 tracking-widest uppercase">TUNING FOneGrid ENGINE...</p>
      </div>
    );
  }

  // Latest year standings
  const latestYear = races.length > 0 ? Math.max(...races.map((r) => r.season)) : 0;
  const yearRaceIds = new Set(races.filter((r) => r.season === latestYear).map((r) => r.id));
  const yearResults = allResults.filter((r) => yearRaceIds.has(r.raceId));
  const yearSprints = sprintResults.filter((s) => yearRaceIds.has(s.raceId));
  const allYearResults = [...yearResults, ...yearSprints];

  const driverStandings: Record<string, number> = {};
  for (const r of allYearResults) {
    driverStandings[r.driverId] = (driverStandings[r.driverId] || 0) + r.points;
  }
  const topDrivers = Object.entries(driverStandings).sort(([, a], [, b]) => b - a).slice(0, 5);

  const constructorStandings: Record<string, number> = {};
  for (const r of allYearResults) {
    constructorStandings[r.constructorId] = (constructorStandings[r.constructorId] || 0) + r.points;
  }
  const topConstructors = Object.entries(constructorStandings).sort(([, a], [, b]) => b - a).slice(0, 5);

  // Helper date parsing
  const upcomingDateStr = upcomingRace
    ? new Date(upcomingRace.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : "";

  return (
    <div id="home-view" className="bg-transparent min-h-screen text-white pb-20">
      {/* 1. Cinematic Banner Slider Showcase */}
      <HeroSection banners={banners} />

      {/* 2. Live Grid Section: Upcoming Weekend & Latest Podium Leaderboard */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 md:-mt-16 relative z-30 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Upcoming Race Weekend Event Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-dark-900 overflow-hidden border border-white/5 shadow-2xl flex flex-col justify-between p-6 glass">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="flex items-center space-x-1.5 text-f1 font-mono text-xs font-bold uppercase tracking-widest">
                <Calendar className="w-4 h-4" />
                <span>Next Grand Prix Weekend</span>
              </span>
              <span className="text-[10px] font-mono font-semibold bg-f1/15 text-f1 px-2.5 py-0.5 rounded uppercase">
                Round {upcomingRace?.round || "N/A"}
              </span>
            </div>

            {upcomingRace ? (
              <div>
                <h3 className="font-display font-extrabold text-2xl md:text-3xl text-white leading-tight uppercase">
                  {upcomingRace.name}
                </h3>
                <p className="text-gray-400 text-xs font-mono tracking-wide mt-1.5 flex items-center">
                  <span>{upcomingDateStr}</span>
                  <span className="mx-2 text-f1">•</span>
                  <span>{upcomingRace.time ? upcomingRace.time.substring(0, 5) + " UTC" : "Local TBA"}</span>
                </p>

                {upcomingCircuit && (
                  <div className="mt-5 p-4 rounded-xl bg-black/40 border border-white/5 flex items-center space-x-4">
                    <img
                      src={upcomingCircuit.imageUrl}
                      alt={upcomingCircuit.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded object-cover brightness-90 filter"
                    />
                    <div>
                      <h4 className="font-display text-xs font-semibold text-white uppercase">{upcomingCircuit.name}</h4>
                      <p className="text-[10px] text-gray-400 font-light leading-snug">{upcomingCircuit.locality}, {upcomingCircuit.country}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No scheduled upcoming Formula 1 weekends found in local store.</p>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-white/5 flex items-center justify-between">
            {upcomingRace && (
              <RouterLink
                to={`/races/${upcomingRace.id}`}
                className="w-full text-center bg-white/5 hover:bg-f1 text-white text-xs font-bold py-3 px-4 rounded-xl border border-white/10 hover:border-transparent transition-all"
              >
                Full Session Schedule
              </RouterLink>
            )}
          </div>
        </div>

        {/* Latest Grand Prix podium Podium Stand */}
        <div className="lg:col-span-7 rounded-2xl bg-dark-900 border border-white/5 shadow-2xl p-6 glass flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <span className="flex items-center space-x-1.5 text-f1 font-mono text-xs font-bold uppercase tracking-widest">
                <Trophy className="w-4 h-4 text-f1" />
                <span>Latest Grand Prix Results</span>
              </span>
              {recentResults && (
                <RouterLink
                  to={`/races/${recentResults.race.id}`}
                  className="text-xs font-mono font-medium text-gray-400 hover:text-f1 flex items-center"
                >
                  <span>Full Leaderboard</span>
                  <ChevronRight className="w-4 h-4" />
                </RouterLink>
              )}
            </div>

            {recentResults ? (
              <div>
                <h3 className="font-display font-bold text-lg text-white/90 uppercase leading-none mb-4">
                  {recentResults.race.name}
                </h3>

                <div className="grid grid-cols-3 gap-3 items-end pt-2">
                  {/* P2 - Silver */}
                  {recentResults.podium[1] && (
                    <RouterLink
                      to={`/drivers/${recentResults.podium[1].driver.id}`}
                      className="flex flex-col items-center group bg-black/30 hover:bg-white/5 rounded-xl p-3 border border-white/5 transition-all text-center"
                    >
                      <div className="relative w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-slate-400/50 bg-dark-950 mb-2">
                        <img
                          src={recentResults.podium[1].driver.imageUrl}
                          alt={recentResults.podium[1].driver.familyName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-bold uppercase leading-none mb-1">P2</span>
                      <p className="font-display font-semibold text-xs md:text-sm text-white group-hover:text-f1 transition-colors leading-tight truncate w-full">
                        {recentResults.podium[1].driver.familyName}
                      </p>
                      <span className="text-[9px] text-gray-500 font-mono italic mt-0.5 truncate w-full">
                        {recentResults.podium[1].constructor.name}
                      </span>
                    </RouterLink>
                  )}

                  {/* P1 - Gold Center */}
                  {recentResults.podium[0] && (
                    <RouterLink
                      to={`/drivers/${recentResults.podium[0].driver.id}`}
                      className="flex flex-col items-center group bg-f1/5 hover:bg-f1/10 rounded-2xl p-4 border border-f1/20 transition-all text-center relative -top-3 glow-f1"
                    >
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-f1 text-white font-mono font-black text-[9px] px-2 py-0.5 rounded-full uppercase leading-none tracking-widest border border-black shadow">
                        Winner
                      </div>
                      <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden border-2 border-yellow-500 bg-dark-950 mb-2">
                        <img
                          src={recentResults.podium[0].driver.imageUrl}
                          alt={recentResults.podium[0].driver.familyName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[10px] font-mono text-yellow-500 font-black uppercase leading-none mb-1">P1</span>
                      <p className="font-display font-black text-sm md:text-base text-white group-hover:text-f1 transition-colors leading-tight truncate w-full">
                        {recentResults.podium[0].driver.familyName}
                      </p>
                      <span className="text-[9px] text-gray-400 font-mono italic mt-0.5 truncate w-full">
                        {recentResults.podium[0].constructor.name}
                      </span>
                    </RouterLink>
                  )}

                  {/* P3 - Bronze */}
                  {recentResults.podium[2] && (
                    <RouterLink
                      to={`/drivers/${recentResults.podium[2].driver.id}`}
                      className="flex flex-col items-center group bg-black/30 hover:bg-white/5 rounded-xl p-3 border border-white/5 transition-all text-center"
                    >
                      <div className="relative w-12 h-12 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-amber-600/50 bg-dark-950 mb-2">
                        <img
                          src={recentResults.podium[2].driver.imageUrl}
                          alt={recentResults.podium[2].driver.familyName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="text-[10px] font-mono text-amber-600 font-bold uppercase leading-none mb-1">P3</span>
                      <p className="font-display font-semibold text-xs md:text-sm text-white group-hover:text-f1 transition-colors leading-tight truncate w-full">
                        {recentResults.podium[2].driver.familyName}
                      </p>
                      <span className="text-[9px] text-gray-500 font-mono italic mt-0.5 truncate w-full">
                        {recentResults.podium[2].constructor.name}
                      </span>
                    </RouterLink>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No recorded completed Grand Prix results are stored database records.</p>
            )}
          </div>
          <div className="mt-3 text-right">
            {recentResults && (
              <span className="text-[9px] text-gray-400 font-mono italic">
                *Official timing points include qualifying adjustments and extra fastest-lap multipliers.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Horizontal content rails */}
      <div className="mt-14 space-y-4">
        
        {/* Rail 1: Featured Championship Contenders */}
        <ContentRail
          title="Featured Championship Drivers"
          subtitle="Cinematic athlete profiles running F1's premiere cockpit grid array"
        >
          {drivers.filter(d => d.featured).map((driver) => {
            const relatedTeamId = getDriverConstructorId(driver.id, allResults, races);
            const relatedTeam = constructors.find((c) => c.id === relatedTeamId);

            return (
              <DriverCard
                key={driver.id}
                driver={driver}
                teamColor={relatedTeam?.colorCode}
                teamName={relatedTeam?.name}
              />
            );
          })}
        </ContentRail>

        {/* Rail 2: Formula 1 Historic Constructors */}
        <ContentRail
          title="Pinnacle Constructors"
          subtitle="Top engineering dynasties defining motorsport borders and chassis milestones"
        >
          {constructors.map((c) => (
            <TeamCard key={c.id} constructor={c} />
          ))}
        </ContentRail>

        {/* Dynamic Standings Preview Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Drivers Standings Mini-list */}
            <div className="bg-dark-900 border border-white/5 rounded-2xl p-6 glass">
              <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-4">
                <span className="flex items-center space-x-1.5 font-display font-medium text-lg uppercase text-white tracking-wider">
                  <Award className="w-5 h-5 text-f1" />
                  <span>World Drivers Championship</span>
                  <span className="text-[10px] font-mono text-gray-500 ml-2 font-normal">{latestYear}</span>
                </span>
                <RouterLink
                  to="/standings"
                  className="text-xs font-mono font-medium text-gray-500 hover:text-f1 transition-colors uppercase tracking-widest"
                >
                  View Standings
                </RouterLink>
              </div>

              <div className="space-y-3 font-mono">
                {topDrivers.map(([driverId, pts], index) => {
                  const d = drivers.find((dr) => dr.id === driverId);
                  const mappedTeamId = d ? getDriverConstructorId(d.id, allResults, races) : null;
                  const mappedTeam = mappedTeamId ? constructors.find((co) => co.id === mappedTeamId) : null;

                  return (
                    <RouterLink
                      key={driverId}
                      to={`/drivers/${driverId}`}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all group"
                    >
                      <div className="flex items-center space-x-3.5">
                        <span className="text-sm font-black text-gray-500 group-hover:text-f1 shrink-0 w-4">
                          {index + 1}
                        </span>
                        <div className="w-7 h-7 rounded-md overflow-hidden shrink-0 flex items-center justify-center">
                          {mappedTeam?.logoUrl ? (
                            <img src={mappedTeam.logoUrl} alt={mappedTeam.name} className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: mappedTeam?.colorCode || "#fff" }} />
                          )}
                        </div>
                        <div className="text-left">
                          <p className="text-xs font-bold font-display text-white group-hover:text-f1 transition-all">
                            {d ? `${d.givenName} ${d.familyName}` : driverId}
                          </p>
                          <p className="text-[9px] text-gray-500 italic font-mono">{mappedTeam?.name || "Independent"}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-black text-white">{pts}</span>
                        <span className="text-[10px] text-gray-500 ml-1">pts</span>
                      </div>
                    </RouterLink>
                  );
                })}
              </div>
            </div>

            {/* Constructors Standings Mini-list */}
            <div className="bg-dark-900 border border-white/5 rounded-2xl p-6 glass">
              <div className="flex items-center justify-between mb-5 border-b border-white/5 pb-4">
                <span className="flex items-center space-x-1.5 font-display font-medium text-lg uppercase text-white tracking-wider">
                  <Layers className="w-5 h-5 text-f1" />
                  <span>World Constructors Championship</span>
                  <span className="text-[10px] font-mono text-gray-500 ml-2 font-normal">{latestYear}</span>
                </span>
                <RouterLink
                  to="/standings"
                  className="text-xs font-mono font-medium text-gray-500 hover:text-f1 transition-colors uppercase tracking-widest"
                >
                  View Standings
                </RouterLink>
              </div>

              <div className="space-y-3 font-mono">
                {topConstructors.map(([constructorId, pts], index) => {
                  const c = constructors.find((co) => co.id === constructorId);
                  const maxPts = topConstructors[0]?.[1] || 1;
                  const pct = Math.min(100, Math.max(10, (pts / maxPts) * 100));

                  return (
                    <RouterLink
                      key={constructorId}
                      to={`/teams/${constructorId}`}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all group"
                    >
                      <div className="flex flex-col flex-grow pr-4">
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-black text-gray-500 group-hover:text-f1 shrink-0 w-4">
                            {index + 1}
                          </span>
                          <div className="w-7 h-7 rounded-md overflow-hidden shrink-0 flex items-center justify-center">
                            {c?.logoUrl ? (
                              <img src={c.logoUrl} alt={c.name} className="w-full h-full object-contain" />
                            ) : (
                              <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: c?.colorCode || "#666" }} />
                            )}
                          </div>
                          <span className="font-display font-bold text-xs text-white group-hover:text-f1 transition-all">
                            {c?.name || constructorId}
                          </span>
                        </div>
                        {/* Custom status bar */}
                        <div className="w-full bg-white/5 h-1 rounded-full mt-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, backgroundColor: c?.colorCode || "#666" }}
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-black text-white">{pts}</span>
                        <span className="text-[10px] text-gray-500 ml-1">pts</span>
                      </div>
                    </RouterLink>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Rail 3: Historic Grand Prix Circuits */}
        <ContentRail
          title="Featured Grand Prix Tracks"
          subtitle="Explore the layout geometry, lap record speed standards, and country profiles of iconic tracks"
        >
          {circuits.map((circ) => (
            <CircuitCard key={circ.id} circuit={circ} />
          ))}
        </ContentRail>

        {/* Rail 4: Active Race Schedule */}
        <ContentRail
          title="Grand Prix Calendar Trackers"
          subtitle="Follow live timelines of official races around the world"
        >
          {races.map((rc) => {
            const pairedCircuit = circuits.find((ci) => ci.id === rc.circuitId);
            return (
              <RaceCard key={rc.id} race={rc} circuit={pairedCircuit} />
            );
          })}
        </ContentRail>

      </div>
    </div>
  );
}
