import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Circuit } from "../types";
import { Search, Map, MapPin } from "lucide-react";
import PageTransition from "../components/PageTransition";
import PageShell from "../components/ui/PageShell";
import Button from "../components/ui/Button";
import { SkeletonCard } from "../components/ui/Skeleton";

const LOAD_MORE_COUNT = 30;

const countryFlags: Record<string, string> = {
  "Australia": "🇦🇺", "Austria": "🇦🇹", "Azerbaijan": "🇦🇿", "Bahrain": "🇧🇭",
  "Belgium": "🇧🇪", "Brazil": "🇧🇷", "Canada": "🇨🇦", "China": "🇨🇳",
  "Denmark": "🇩🇰", "Finland": "🇫🇮", "France": "🇫🇷", "Germany": "🇩🇪",
  "Hungary": "🇭🇺", "India": "🇮🇳", "Italy": "🇮🇹", "Japan": "🇯🇵",
  "Malaysia": "🇲🇾", "Mexico": "🇲🇽", "Monaco": "🇲🇨", "Morocco": "🇲🇦",
  "Netherlands": "🇳🇱", "New Zealand": "🇳🇿", "Poland": "🇵🇱", "Portugal": "🇵🇹",
  "Qatar": "🇶🇦", "Russia": "🇷🇺", "Saudi Arabia": "🇸🇦", "Singapore": "🇸🇬",
  "South Africa": "🇿🇦", "South Korea": "🇰🇷", "Spain": "🇪🇸", "Sweden": "🇸🇪",
  "Switzerland": "🇨🇭", "Turkey": "🇹🇷", "UAE": "🇦🇪", "UK": "🇬🇧",
  "United Arab Emirates": "🇦🇪", "United Kingdom": "🇬🇧", "USA": "🇺🇸",
  "United States": "🇺🇸", "Abu Dhabi": "🇦🇪", "Europe": "🇪🇺",
};

function getFlag(country: string): string {
  return countryFlags[country] || "🏁";
}

export default function Circuits() {
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(LOAD_MORE_COUNT);

  useEffect(() => {
    async function fetchCircuits() {
      try {
        setLoading(true);
        const data = await db.getCircuits();
        setCircuits(data);
      } catch (err) {
        console.error("Error loading circuits list:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCircuits();
  }, []);

  const filteredCircuits = circuits.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.locality.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const visibleCircuits = filteredCircuits.slice(0, visibleCount);
  const hasMore = visibleCount < filteredCircuits.length;

  if (loading) {
    return (
      <PageTransition>
        <PageShell>
          <div className="mb-6">
            <div className="w-48 h-9 rounded-md animate-shimmer mb-3 bg-white/5" />
            <div className="w-72 h-4 rounded-md animate-shimmer bg-white/5" />
          </div>
          <div className="w-full h-14 rounded-none animate-shimmer mb-8 bg-white/5" />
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
            Circuits
          </h1>
          <p className="text-sm md:text-base text-text-secondary">
            Explore Formula 1 circuits from every era.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8" style={{ maxWidth: "480px" }}>
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none text-text-secondary" />
          <input
            type="text"
            placeholder="Search Circuits"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-14 text-sm text-white placeholder-white/40 rounded-none outline-none transition-all duration-300 bg-white/5 border border-border focus:border-f1-red pl-12 pr-5 backdrop-blur-md"
            style={{ fontFamily: "var(--font-sans)" }}
          />
        </div>

        {/* Circuits Grid */}
        {visibleCircuits.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
              {visibleCircuits.map((circuit, idx) => (
                <motion.div
                  key={circuit.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.025, ease: "easeOut" }}
                >
                  <Link
                    to={`/circuits/${circuit.id}`}
                    className="group relative block rounded-none overflow-hidden border border-border bg-bg-surface hover:border-white/20"
                    style={{ aspectRatio: "1.4 / 1" }}
                  >
                    {/* Content */}
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      {/* Top: Circuit name (overlays image) */}
                      <div className="max-w-[75%]">
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-3">
                            {circuit.name}
                          </span>
                          <span className="block text-[10px] md:text-xs mt-0.5 truncate text-text-secondary">
                            <MapPin className="w-2.5 h-2.5 inline-block align-middle mr-0.5 text-f1-red" />
                            {circuit.locality}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Circuit image - right side */}
                    {circuit.imageUrl && (
                      <div
                        className="absolute bottom-0 right-0 h-full z-[5] pointer-events-none opacity-50"
                        style={{ width: "50%" }}
                      >
                        <img
                          src={circuit.imageUrl}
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
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="flex justify-center mt-10">
                <Button variant="primary" size="lg" onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_COUNT)}>
                  Load More
                </Button>
              </div>
            )}

            {/* Count */}
            <div className="text-center mt-6">
              <span className="text-[10px] uppercase tracking-widest text-text-secondary" style={{ fontFamily: "var(--font-display)" }}>
                Showing {visibleCircuits.length} of {filteredCircuits.length} circuits
              </span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-white/5">
              <Map className="w-10 h-10 text-text-secondary" />
            </div>
            <h3
              className="text-xl font-bold text-white mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              No circuits found
            </h3>
            <p className="text-sm text-text-secondary">
              Try another search.
            </p>
          </div>
        )}
      </PageShell>
    </PageTransition>
  );
}
