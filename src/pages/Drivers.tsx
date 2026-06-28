import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult } from "../types";
import { getDriverConstructorId } from "../lib/teamLinks";
import { Search, Trophy, UserX } from "lucide-react";
import PageTransition from "../components/PageTransition";
import PageShell from "../components/ui/PageShell";
import Button from "../components/ui/Button";
import { SkeletonCard } from "../components/ui/Skeleton";

const LOAD_MORE_COUNT = 50;

function hexToRgba(hex: string, alpha: number): string {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export default function Drivers() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(LOAD_MORE_COUNT);

  useEffect(() => {
    async function fetchDriversData() {
      try {
        setLoading(true);
        const [loadedDrivers, loadedConstructors, loadedResults, loadedRaces] = await Promise.all([
          db.getDrivers(),
          db.getConstructors(),
          db.getResults(),
          db.getRaces()
        ]);
        setDrivers(loadedDrivers);
        setConstructors(loadedConstructors);
        setResults(loadedResults);
        setRaces(loadedRaces);
      } catch (err) {
        console.error("Error loading drivers:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchDriversData();
  }, []);

  const currentSeason = races.length > 0 ? Math.max(...races.map(r => r.season)) : new Date().getFullYear();
  const currentSeasonRaceIds = new Set(races.filter(r => r.season === currentSeason).map(r => r.id));
  const activeDriverIds = new Set(results.filter(r => currentSeasonRaceIds.has(r.raceId)).map(r => r.driverId));

  const filteredDrivers = drivers
    .filter((d) => {
      const fullName = `${d.givenName} ${d.familyName}`.toLowerCase();
      const matchSearch = fullName.includes(searchQuery.toLowerCase()) || d.nationality.toLowerCase().includes(searchQuery.toLowerCase()) || d.code.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    })
    .sort((a, b) => {
      const aActive = activeDriverIds.has(a.id);
      const bActive = activeDriverIds.has(b.id);
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      return 0;
    });

  const visibleDrivers = filteredDrivers.slice(0, visibleCount);
  const hasMore = visibleCount < filteredDrivers.length;

  if (loading) {
    return (
      <PageTransition>
        <PageShell>
          <div className="mb-6">
            <div className="w-48 h-9 rounded-md animate-shimmer mb-3 bg-bg-surface" />
            <div className="w-72 h-4 rounded-md animate-shimmer bg-bg-surface" />
          </div>
          <div className="w-full h-14 rounded-none animate-shimmer mb-8 bg-bg-surface" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
            {Array.from({ length: 20 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </PageShell>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <PageShell>
        {/* Page Header */}
        <div className="mb-8">
          <h1
            className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-none mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Drivers
          </h1>
          <p className="text-sm md:text-base text-text-secondary">
            Explore Formula 1 drivers from every era.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8" style={{ maxWidth: "480px" }}>
          <Search
            className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none text-text-secondary"
          />
          <input
            type="text"
            placeholder="Search Drivers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-14 text-sm text-white placeholder-white/40 rounded-none outline-none transition-all duration-300 bg-white/[0.06] border border-border pl-12 pr-5 backdrop-blur-md focus:border-f1-red"
            style={{ fontFamily: "var(--font-sans)" }}
          />
        </div>

        {/* Drivers Grid */}
        {visibleDrivers.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
              {visibleDrivers.map((driver, idx) => {
                const relatedTeamId = getDriverConstructorId(driver.id, results, races);
                const relatedTeam = constructors.find((c) => c.id === relatedTeamId);
                const teamColor = relatedTeam?.colorCode || "#E10600";
                const isActive = activeDriverIds.has(driver.id);

                return (
                  <motion.div
                    key={driver.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.025, ease: "easeOut" }}
                  >
                    <Link
                      to={`/drivers/${driver.id}`}
                      className={`group relative block rounded-none overflow-hidden border border-border bg-bg-surface ${isActive ? "" : "opacity-55"}`}
                      style={{ aspectRatio: "1.4 / 1" }}
                    >
                      {/* Content */}
                      <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                        {/* Top left: Name */}
                        <div className="max-w-[60%]">
                          <div style={{ fontFamily: "var(--font-display)" }}>
                            <span className="block text-xs md:text-sm font-semibold text-white leading-tight truncate">
                              {driver.givenName}
                            </span>
                            <span className="block text-sm md:text-base lg:text-lg font-black uppercase text-white leading-tight truncate">
                              {driver.familyName}
                            </span>
                          </div>
                        </div>

                        {/* Bottom left: Number */}
                        {driver.permanentNumber && (
                          <div>
                            <span
                              className="font-black leading-none font-mono"
                              style={{
                                fontSize: "clamp(28px, 4vw, 40px)",
                                opacity: 0.9,
                                color: "#FFFFFF",
                              }}
                            >
                              {driver.permanentNumber}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Driver image - right side cutout */}
                      <div
                        className="absolute bottom-0 right-0 h-full z-10 pointer-events-none"
                        style={{ width: "55%" }}
                      >
                        <img
                          src={driver.poleImageUrl || driver.imageUrl || driver.imageUrlEven || driver.imageUrlOdd || ""}
                          alt={driver.familyName}
                          className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                          style={{
                            objectFit: "contain",
                            objectPosition: "right bottom",
                            filter: isActive ? "none" : "grayscale(0.6)",
                          }}
                          loading="lazy"
                        />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Load More */}
            {hasMore && (
              <motion.div
                className="flex justify-center mt-10"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_COUNT)}
                >
                  Load More
                </Button>
              </motion.div>
            )}

            {/* Count */}
            <div className="text-center mt-6">
              <span className="text-[10px] uppercase tracking-widest text-text-secondary" style={{ fontFamily: "var(--font-display)" }}>
                Showing {visibleDrivers.length} of {filteredDrivers.length} drivers
              </span>
            </div>
          </>
        ) : (
          <motion.div
            className="flex flex-col items-center justify-center py-24"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-white/[0.05]"
            >
              <UserX className="w-10 h-10 text-text-secondary" />
            </div>
            <h3
              className="text-xl font-bold text-white mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              No drivers found
            </h3>
            <p className="text-sm text-text-secondary">
              Try another search.
            </p>
          </motion.div>
        )}

      </PageShell>
    </PageTransition>
  );
}
