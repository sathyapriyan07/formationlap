import { useEffect, useState } from "react";
import { db } from "../lib/db";
import { Constructor } from "../types";
import TeamCard from "../components/TeamCard";
import { Layers, Search, Trophy, RefreshCw } from "lucide-react";

export default function Teams() {
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "#14181C" }}>
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs uppercase tracking-widest mt-4" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>Loading constructors...</p>
      </div>
    );
  }

  const filteredTeams = constructors.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.nationality.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="constructors-directory" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#14181C" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Layers className="w-4 h-4" style={{ color: "#E8002D" }} />
            <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#8899a6", fontFamily: "var(--font-display)" }}>
              World Constructors Championship
            </span>
          </div>
          <h1 className="font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3" style={{ fontFamily: "var(--font-display)" }}>
            F1 Constructors
          </h1>
          <p className="text-sm md:text-base leading-relaxed" style={{ color: "#8899a6" }}>
            Explore the profile details, historical milestones, points aggregates, and driver pairings of the ultimate engineering teams on the grid.
          </p>
        </div>

        {/* Search bar */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 mb-8 p-4 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#8899a6" }} />
            <input
              type="text"
              placeholder="Search constructor by brand name or origin headquarters..."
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
              Active Factories: {filteredTeams.length}
            </span>
          </div>
        </div>

        {/* Team grid */}
        {filteredTeams.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTeams.map((team, index) => (
              <div key={team.id} className="relative group/parent">
                <div className="absolute top-2 left-2 z-20 pointer-events-none font-black text-xs px-3 py-1 text-white border border-white/10" style={{ backgroundColor: "#14181C", fontFamily: "var(--font-display)" }}>
                  RANK {constructors.findIndex((c) => c.id === team.id) + 1}
                </div>
                <TeamCard constructor={team} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#1A1C23" }}>
            <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#8899a6" }} />
            <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Team Factories Found</h3>
            <p className="text-sm mt-1" style={{ color: "#8899a6" }}>There are no constructor team entries that matched your search filter.</p>
          </div>
        )}

      </div>
    </div>
  );
}
