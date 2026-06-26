import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor } from "../types";
import TeamCard from "../components/TeamCard";
import { Layers, Search, Trophy, RefreshCw, LayoutGrid, List, BarChart3 } from "lucide-react";

export default function Teams() {
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list" | "timeline">("grid");
  const [teamFilter, setTeamFilter] = useState<"all" | "active" | "historic">("all");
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
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: "#000000" }}>
        <RefreshCw className="w-8 h-8 text-[#E10600] " />
        <p className="text-xs uppercase tracking-widest mt-4" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>Loading constructors...</p>
      </div>
    );
  }

  const filteredTeams = constructors.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.nationality.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeTeams = filteredTeams.filter((c) => c.position != null && c.position > 0);
  const historicTeams = filteredTeams.filter((c) => c.position == null || c.position === 0);

  const displayTeams = teamFilter === "all" ? filteredTeams : teamFilter === "active" ? activeTeams : historicTeams;

  const maxPoints = Math.max(...displayTeams.map((c) => c.points), 1);

  const filterTabs = [
    { key: "all" as const, label: "All Teams", count: filteredTeams.length },
    { key: "active" as const, label: "Active", count: activeTeams.length },
    { key: "historic" as const, label: "Historic", count: historicTeams.length },
  ];

  const viewOptions = [
    { key: "grid" as const, icon: LayoutGrid, label: "Grid" },
    { key: "list" as const, icon: List, label: "List" },
    { key: "timeline" as const, icon: BarChart3, label: "Timeline" },
  ];

  return (
    <div id="constructors-directory" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-1.5 mb-3">
            <Layers className="w-4 h-4" style={{ color: "#E10600" }} />
            <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
              World Constructors Championship
            </span>
          </div>
          <h1 className="font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-3" style={{ fontFamily: "var(--font-display)" }}>
            F1 Constructors
          </h1>
          <p className="text-sm md:text-base leading-relaxed" style={{ color: "#A1A1AA" }}>
            Explore the profile details, historical milestones, points aggregates, and driver pairings of the ultimate engineering teams on the grid.
          </p>
        </div>

        {/* Active / Historic filter tabs */}
        <div className="flex border-b border-white/10 mb-6">
          {filterTabs.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTeamFilter(key)}
              className={`py-2.5 px-5 text-[11px] uppercase font-bold tracking-wider transition-all cursor-pointer border-b-2 ${
                teamFilter === key
                  ? "text-[#E10600] border-[#E10600]"
                  : "text-[#A1A1AA] border-transparent hover:text-white"
              }`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {label}
              <span className="ml-1.5 text-[10px] opacity-60">({count})</span>
            </button>
          ))}
        </div>

        {/* Search bar + View toggles */}
        <div className="flex flex-col sm:flex-row items-center sm:justify-between gap-4 mb-8 p-4 border border-white/5" style={{ backgroundColor: "#111111" }}>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#A1A1AA" }} />
            <input
              type="text"
              placeholder="Search constructor by brand name or origin headquarters..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-white/10 text-xs font-medium text-white pl-10 pr-4 py-2.5 focus:outline-none transition-colors"
              style={{ backgroundColor: "#0A0A0A", borderRadius: 0 }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#E10600")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* View switcher */}
            <div className="flex border border-white/10">
              {viewOptions.map(({ key, icon: Icon, label }) => (
                <button
                  key={key}
                  onClick={() => setViewMode(key)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-[10px] uppercase font-bold tracking-wider transition-all cursor-pointer ${
                    viewMode === key
                      ? "text-white bg-[#E10600]"
                      : "text-[#A1A1AA] hover:text-white bg-transparent"
                  }`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <span className="text-[10px] uppercase tracking-widest" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>
              {displayTeams.length} team{displayTeams.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Grid View */}
        {viewMode === "grid" && (
          displayTeams.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {displayTeams.map((team) => (
                <div key={team.id}>
                  <TeamCard constructor={team} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#111111" }}>
              <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#A1A1AA" }} />
              <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Team Factories Found</h3>
              <p className="text-sm mt-1" style={{ color: "#A1A1AA" }}>There are no constructor team entries that matched your search filter.</p>
            </div>
          )
        )}

        {/* Compact List View */}
        {viewMode === "list" && (
          displayTeams.length > 0 ? (
            <div className="border border-white/5" style={{ backgroundColor: "#111111" }}>
              {/* Table header */}
              <div className="flex items-center gap-4 px-5 py-3 border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                <span className="w-8 shrink-0 text-center">#</span>
                <span className="w-8 shrink-0" />
                <span className="flex-1">Constructor</span>
                <span className="w-16 shrink-0 text-right">Points</span>
                <span className="w-12 shrink-0 text-right">Wins</span>
                <span className="w-16 shrink-0 text-right">Titles</span>
                <span className="w-20 shrink-0 text-right hidden sm:block">Standing</span>
              </div>
              {displayTeams
                .sort((a, b) => (b.points || 0) - (a.points || 0))
                .map((team, idx) => (
                  <Link
                    key={team.id}
                    to={`/teams/${team.id}`}
                    className="flex items-center gap-4 px-5 py-3 border-b border-white/5 hover:bg-white/[0.03] transition-colors group"
                  >
                    <span className="w-8 shrink-0 text-center text-[11px] font-black text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                    <div className="w-8 shrink-0 flex items-center justify-center">
                      {team.logoUrl && (
                        <img src={team.logoUrl} alt={team.name} className="w-6 h-6 object-contain" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-bold text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>{team.name}</span>
                      {team.nationalityImageUrl && <img src={team.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}<span className="text-[10px] text-[#A1A1AA]">{team.nationality}</span>
                    </div>
                    <span className="w-16 shrink-0 text-right text-sm font-bold text-white">{team.points}</span>
                    <span className="w-12 shrink-0 text-right text-sm font-bold text-white">{team.wins}</span>
                    <span className="w-16 shrink-0 text-right text-sm font-bold text-white">{team.championships}</span>
                    <span className="w-20 shrink-0 text-right text-sm font-bold text-white hidden sm:block">P{team.position || "—"}</span>
                  </Link>
                ))}
            </div>
          ) : (
            <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#111111" }}>
              <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#A1A1AA" }} />
              <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Team Factories Found</h3>
              <p className="text-sm mt-1" style={{ color: "#A1A1AA" }}>There are no constructor team entries that matched your search filter.</p>
            </div>
          )
        )}

        {/* Timeline View */}
        {viewMode === "timeline" && (
          displayTeams.length > 0 ? (
            <div className="space-y-1">
              {displayTeams
                .sort((a, b) => (b.points || 0) - (a.points || 0))
                .map((team, idx) => {
                  const barWidth = maxPoints > 0 ? (team.points / maxPoints) * 100 : 0;
                  const color = team.colorCode || "#E10600";
                  return (
                    <Link
                      key={team.id}
                      to={`/teams/${team.id}`}
                      className="flex items-center gap-4 px-5 py-2.5 bg-[#111111] border border-white/5 hover:border-white/10 hover:bg-white/[0.03] transition-all group"
                    >
                      <span className="w-8 shrink-0 text-center text-[11px] font-black text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                      <div className="w-8 shrink-0 flex items-center justify-center">
                        {team.logoUrl && (
                          <img src={team.logoUrl} alt={team.name} className="w-6 h-6 object-contain" />
                        )}
                      </div>
                      <div className="w-36 shrink-0 min-w-0">
                        <span className="text-sm font-bold text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>{team.name}</span>
                      </div>
                      <div className="flex-1 relative h-6">
                        <div
                          className="absolute left-0 top-1/2 -translate-y-1/2 h-3 transition-all duration-300 group-hover:h-4"
                          style={{ width: `${Math.max(barWidth, 2)}%`, backgroundColor: color, opacity: 0.8 }}
                        />
                        {barWidth > 15 && (
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-white mix-blend-difference z-10">
                            {team.points} pts
                          </span>
                        )}
                      </div>
                      <div className="w-16 shrink-0 text-right text-xs text-[#A1A1AA]">
                        <span className="font-bold text-white">{team.wins}</span> wins
                      </div>
                      <div className="w-12 shrink-0 text-right text-xs text-[#A1A1AA]">
                        <span className="font-bold text-white">{team.championships}</span> titles
                      </div>
                    </Link>
                  );
                })}
            </div>
          ) : (
            <div className="text-center py-20 border border-white/5" style={{ backgroundColor: "#111111" }}>
              <Trophy className="w-10 h-10 mx-auto mb-3" style={{ color: "#A1A1AA" }} />
              <h3 className="font-bold text-lg text-white" style={{ fontFamily: "var(--font-display)" }}>No Team Factories Found</h3>
              <p className="text-sm mt-1" style={{ color: "#A1A1AA" }}>There are no constructor team entries that matched your search filter.</p>
            </div>
          )
        )}

      </div>
    </div>
  );
}
