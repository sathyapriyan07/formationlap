import { useEffect, useState } from "react";
import { db } from "../lib/db";
import { Circuit } from "../types";
import CircuitCard from "../components/CircuitCard";
import { Map, Search, Trophy, RefreshCw } from "lucide-react";

export default function Circuits() {
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "#14181C" }}>
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs uppercase tracking-widest mt-4" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>Loading circuits...</p>
      </div>
    );
  }

  const filteredCircuits = circuits.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.locality.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="circuits-directory-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#14181C" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Map className="w-4 h-4" style={{ color: "#E8002D" }} />
            <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>
              Grands Prix Host Track Directories
            </span>
          </div>
          <h1 className="font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3" style={{ fontFamily: "var(--font-display)" }}>
            F1 Circuits
          </h1>
          <p className="text-sm md:text-base leading-relaxed" style={{ color: "#8899a6" }}>
            Explore track elevations, high speed bends, official safety configurations, and historical telemetry lap records set across Grand Prix hosting tracks.
          </p>
        </div>

        {/* Search controls */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 mb-8 p-4 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#8899a6" }} />
            <input
              type="text"
              placeholder="Search track by name, locality city, or country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-white/10 text-xs font-medium text-white pl-10 pr-4 py-2.5 focus:outline-none transition-colors"
              style={{ backgroundColor: "#14181C", borderRadius: 0 }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#E8002D")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] uppercase tracking-widest" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>
              Available Tracks: {filteredCircuits.length}
            </span>
          </div>
        </div>

        {/* Circuit grid */}
        {filteredCircuits.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCircuits.map((circuit) => (
              <CircuitCard key={circuit.id} circuit={circuit} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
            <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#8899a6" }} />
            <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Tracks Found</h3>
            <p className="text-sm mt-1" style={{ color: "#8899a6" }}>There are no circuits that matched your query search filters.</p>
          </div>
        )}

      </div>
    </div>
  );
}
