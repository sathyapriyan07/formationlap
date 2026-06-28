import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { db } from "../lib/db";
import { Circuit } from "../types";
import { Search, Map, MapPin, Zap, Timer } from "lucide-react";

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

function SkeletonCard() {
  return (
    <div className="relative rounded-[20px] overflow-hidden" style={{ backgroundColor: "#1A1A22", aspectRatio: "1.4 / 1" }}>
      <div className="absolute inset-0 animate-shimmer" />
    </div>
  );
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
      <div className="min-h-screen pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="mb-6">
            <div className="w-48 h-9 rounded-md animate-shimmer mb-3" style={{ backgroundColor: "#1A1A22" }} />
            <div className="w-72 h-4 rounded-md animate-shimmer" style={{ backgroundColor: "#1A1A22" }} />
          </div>
          <div className="w-full h-14 rounded-[9999px] animate-shimmer mb-8" style={{ backgroundColor: "#1A1A22" }} />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5">
            {Array.from({ length: 20 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen pt-24 pb-20"
      style={{ backgroundColor: "#000000" }}
    >
      <div className="max-w-7xl mx-auto px-5 lg:px-8">

        {/* Page Header */}
        <div className="mb-8">
          <h1
            className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-none mb-3"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Circuits
          </h1>
          <p className="text-sm md:text-base" style={{ color: "#A1A1AA" }}>
            Explore Formula 1 circuits from every era.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8" style={{ maxWidth: "480px" }}>
          <Search
            className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none"
            style={{ color: "#A1A1AA" }}
          />
          <input
            type="text"
            placeholder="Search Circuits"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "#E10600";
              e.currentTarget.style.boxShadow = "0 0 20px rgba(225,6,0,0.15)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
              e.currentTarget.style.boxShadow = "none";
            }}
            className="w-full text-sm text-white placeholder-white/40 rounded-[9999px] outline-none transition-all duration-300"
            style={{
              height: "56px",
              paddingLeft: "48px",
              paddingRight: "20px",
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              fontFamily: "var(--font-sans)",
            }}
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
                    className="group relative block rounded-[20px] overflow-hidden transition-all duration-250"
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
                    {/* Background layers */}
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      {/* Carbon fiber texture */}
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

                    {/* Content */}
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      {/* Top: Circuit name (overlays image) */}
                      <div className="max-w-[75%]">
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="block text-xs md:text-sm lg:text-base font-black uppercase text-white leading-tight line-clamp-3">
                            {circuit.name}
                          </span>
                          <span className="block text-[10px] md:text-xs mt-0.5 truncate" style={{ color: "#A1A1AA" }}>
                            <MapPin className="w-2.5 h-2.5 inline-block align-middle mr-0.5" style={{ color: "#E10600" }} />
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
              <motion.div
                className="flex justify-center mt-10"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <button
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_COUNT)}
                  className="relative px-10 py-3.5 rounded-[9999px] text-sm font-bold text-white uppercase tracking-wider transition-all duration-200 active:scale-95"
                  style={{
                    backgroundColor: "#E10600",
                    fontFamily: "var(--font-display)",
                    boxShadow: "0 4px 20px rgba(225,6,0,0.25)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#cc0000";
                    e.currentTarget.style.boxShadow = "0 6px 28px rgba(225,6,0,0.35)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#E10600";
                    e.currentTarget.style.boxShadow = "0 4px 20px rgba(225,6,0,0.25)";
                  }}
                >
                  Load More
                </button>
              </motion.div>
            )}

            {/* Count */}
            <div className="text-center mt-6">
              <span className="text-[10px] uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
                Showing {visibleCircuits.length} of {filteredCircuits.length} circuits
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
              className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
              style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
            >
              <Map className="w-10 h-10" style={{ color: "#A1A1AA" }} />
            </div>
            <h3
              className="text-xl font-bold text-white mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              No circuits found
            </h3>
            <p className="text-sm" style={{ color: "#A1A1AA" }}>
              Try another search.
            </p>
          </motion.div>
        )}

      </div>
    </motion.div>
  );
}
