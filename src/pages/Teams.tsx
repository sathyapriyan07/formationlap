import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Constructor } from "../types";
import { Search, Trophy, Building2, Users } from "lucide-react";
import PageTransition from "../components/PageTransition";
import PageShell from "../components/ui/PageShell";
import Button from "../components/ui/Button";
import { SkeletonCard } from "../components/ui/Skeleton";

const LOAD_MORE_COUNT = 30;

function hexToRgba(hex: string, alpha: number): string {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export default function Teams() {
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState<"all" | "active" | "historic">("all");
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(LOAD_MORE_COUNT);

  useEffect(() => {
    async function fetchTeams() {
      try {
        setLoading(true);
        const data = await db.getConstructors();
        setConstructors(data);
      } catch (err) {
        console.error("Error loading teams list:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTeams();
  }, []);

  const filteredTeams = constructors.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.nationality.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeTeams = filteredTeams.filter((c) => c.position != null && c.position > 0);
  const historicTeams = filteredTeams.filter((c) => c.position == null || c.position === 0);
  const displayTeams = teamFilter === "all" ? filteredTeams : teamFilter === "active" ? activeTeams : historicTeams;

  const visibleTeams = displayTeams.slice(0, visibleCount);
  const hasMore = visibleCount < displayTeams.length;

  const filterTabs = [
    { key: "all" as const, label: "All Teams", count: filteredTeams.length },
    { key: "active" as const, label: "Active", count: activeTeams.length },
    { key: "historic" as const, label: "Historic", count: historicTeams.length },
  ];

  if (loading) {
    return (
      <PageTransition>
        <PageShell className="bg-bg-base">
          <div className="mb-6">
            <div className="w-48 h-9 rounded-md animate-shimmer mb-3 bg-bg-surface" />
            <div className="w-72 h-4 rounded-md animate-shimmer bg-bg-surface" />
          </div>
          <div className="w-full h-14 rounded-sm animate-shimmer mb-8 bg-bg-surface" />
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
      <PageShell className="bg-bg-base">

        {/* Page Header */}
        <div className="mb-8 pt-8 md:pt-12">
          <h1
            className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-none mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Teams
          </h1>
          <p className="text-sm md:text-base text-text-secondary">
            Explore Formula 1 teams from every era.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6 max-w-[480px]">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none text-text-secondary" />
          <input
            type="text"
            placeholder="Search Teams"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-14 text-sm text-white placeholder-white/40 rounded-sm outline-none transition-all duration-300 pl-12 pr-5 border border-border bg-white/[0.06] focus:border-f1-red"
            style={{
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              fontFamily: "var(--font-sans)",
            }}
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8">
          {filterTabs.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTeamFilter(key)}
              className={`relative text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer px-[18px] py-2 rounded-sm ${
                teamFilter === key
                  ? "text-white bg-f1-red/15 border border-f1-red/30"
                  : "text-text-secondary bg-white/[0.05] border border-white/[0.06] hover:bg-white/[0.08]"
              }`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {label}
              <span className="ml-1.5 opacity-60">({count})</span>
            </button>
          ))}
        </div>

        {/* Teams Grid */}
        {visibleTeams.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
              {visibleTeams.map((team, idx) => {
                const color = team.colorCode || "#E10600";
                const isActive = team.position != null && team.position > 0;

                return (
                  <motion.div
                    key={team.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.025, ease: "easeOut" }}
                  >
                    <Link
                      to={`/teams/${team.id}`}
                      className={`group relative block rounded-none overflow-hidden bg-bg-surface border border-border hover:border-white/15 ${isActive ? "" : "opacity-55"}`}
                      style={{ aspectRatio: "1.4 / 1" }}
                    >
                      {/* Left team color strip */}
                      <div
                        className="absolute left-0 top-0 bottom-0 z-20"
                        style={{ width: "4px", backgroundColor: color }}
                      />

                      {/* Background layers */}
                      <div className="absolute inset-0 rounded-none overflow-hidden">
                        {/* Team color gradient wash */}
                        <div
                          className="absolute inset-0 transition-opacity duration-250 group-hover:opacity-30"
                          style={{
                            opacity: 0.08,
                            background: `linear-gradient(135deg, ${hexToRgba(color, 0.4)} 0%, transparent 60%)`,
                          }}
                        />

                        {/* Bottom team color glow */}
                        <div
                          className="absolute bottom-0 left-0 right-0 h-1/3 transition-opacity duration-250"
                          style={{
                            opacity: 0.08,
                            background: `linear-gradient(to top, ${hexToRgba(color, 0.3)} 0%, transparent 100%)`,
                          }}
                        />
                      </div>

                      {/* Content */}
                      <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                        {/* Top: Logo + Name */}
                        <div className="flex items-start gap-3">
                          {team.logoUrl && (
                            <div className="w-10 h-10 lg:w-12 lg:h-12 shrink-0 rounded-xl overflow-hidden flex items-center justify-center bg-white/[0.06]">
                              <img
                                src={team.logoUrl}
                                alt={team.name}
                                className="w-7 h-7 lg:w-8 lg:h-8 object-contain"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3
                              className="text-sm lg:text-base font-black uppercase text-white leading-tight truncate"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              {team.name}
                            </h3>
                            <p className="text-[10px] lg:text-xs mt-0.5 truncate text-text-secondary">
                              {team.nationalityImageUrl && (
                                <img src={team.nationalityImageUrl} alt="" className="w-4 h-3 object-contain inline-block align-middle mr-1" />
                              )}
                              {team.nationality}
                            </p>
                          </div>
                        </div>

                        {/* Bottom: Stats */}
                        <div className="grid grid-cols-3 gap-1">
                          {[
                            { label: "Pts", value: team.points },
                            { label: "Wins", value: team.wins },
                            { label: "Titles", value: team.championships },
                          ].map(({ label, value }) => (
                            <div key={label} className="text-center">
                              <p className="text-[9px] uppercase tracking-wider text-text-secondary" style={{ fontFamily: "var(--font-display)" }}>
                                {label}
                              </p>
                              <p className="text-sm lg:text-base font-black tabular-nums text-white mt-0.5" style={{ fontFamily: "var(--font-display)" }}>
                                {value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Team car image - right side background */}
                      {team.imageUrl && (
                        <div
                          className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-40"
                          style={{ width: "50%" }}
                        >
                          <img
                            src={team.imageUrl}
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
                Showing {visibleTeams.length} of {displayTeams.length} teams
              </span>
            </div>
          </>
        ) : (
          <motion.div
            className="flex flex-col items-center justify-center py-24"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-white/[0.05]">
              <Building2 className="w-10 h-10 text-text-secondary" />
            </div>
            <h3
              className="text-xl font-bold text-white mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              No teams found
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
