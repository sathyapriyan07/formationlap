import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race } from "../types";
import { Search as SearchIcon, Award, Layers, MapPin, Calendar, HelpCircle, RefreshCw } from "lucide-react";

export default function Search() {
  const [query, setQuery] = useState("");
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSearchIndices() {
      try {
        setLoading(true);
        const [dr, co, ci, ra] = await Promise.all([
          db.getDrivers(),
          db.getConstructors(),
          db.getCircuits(),
          db.getRaces()
        ]);
        setDrivers(dr);
        setConstructors(co);
        setCircuits(ci);
        setRaces(ra);
      } catch (err) {
        console.error("Error loaded search index:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSearchIndices();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">SEEDING UNIFIED INDEX SEARCH...</p>
      </div>
    );
  }

  // Matching logic
  const normalizedQuery = query.toLowerCase().trim();

  const matchedDrivers = normalizedQuery
    ? drivers.filter(
        (d) =>
          d.givenName.toLowerCase().includes(normalizedQuery) ||
          d.familyName.toLowerCase().includes(normalizedQuery) ||
          d.code.toLowerCase().includes(normalizedQuery) ||
          d.nationality.toLowerCase().includes(normalizedQuery)
      )
    : [];

  const matchedConstructors = normalizedQuery
    ? constructors.filter(
        (co) =>
          co.name.toLowerCase().includes(normalizedQuery) ||
          co.nationality.toLowerCase().includes(normalizedQuery)
      )
    : [];

  const matchedCircuits = normalizedQuery
    ? circuits.filter(
        (ci) =>
          ci.name.toLowerCase().includes(normalizedQuery) ||
          ci.country.toLowerCase().includes(normalizedQuery) ||
          ci.locality.toLowerCase().includes(normalizedQuery)
      )
    : [];

  const matchedRaces = normalizedQuery
    ? races.filter(
        (ra) =>
          ra.name.toLowerCase().includes(normalizedQuery) ||
          ra.season.toString().includes(normalizedQuery)
      )
    : [];

  const hasAnyMatches =
    matchedDrivers.length > 0 ||
    matchedConstructors.length > 0 ||
    matchedCircuits.length > 0 ||
    matchedRaces.length > 0;

  return (
    <div id="unified-search-view" className="bg-transparent min-h-screen text-white pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Cinematic Title text */}
        <div className="text-center mb-8">
          <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2">
            Global Search
          </h1>
          <p className="text-gray-400 text-sm font-light max-w-md mx-auto">
            Classified queries indexing teams, active drivers, track telemetry configurations, and scheduled season rounds.
          </p>
        </div>

        {/* Floating high-end Input banner search */}
        <div className="relative rounded-2xl bg-dark-900 border border-white/5 p-4 shadow-2xl glass mb-12">
          <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Query athlete name, constructor brand, race calendar, country..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl text-sm font-mono text-white pl-12 pr-4 py-3.5 focus:outline-none focus:border-f1 focus:ring-1 focus:ring-f1/30 transition-all font-medium"
              autoFocus
            />
          </div>
        </div>

        {/* Match classifications sections */}
        {query.trim() === "" ? (
          <div className="text-center py-16 text-gray-500 font-mono">
            <HelpCircle className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-xs uppercase tracking-widest">Awaiting filter input parameters...</p>
            <p className="text-[10px] text-gray-600 mt-1 max-w-xs mx-auto">
              Type keywords above to instantly query databases for matching drivers, constructors, circuits, or Grands Prix.
            </p>
          </div>
        ) : hasAnyMatches ? (
          <div className="space-y-10">
            
            {/* Drivers Match row */}
            {matchedDrivers.length > 0 && (
              <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 glass">
                <h3 className="font-display font-semibold text-xs text-f1 uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <Award className="w-4 h-4" />
                  <span>Matching Drivers ({matchedDrivers.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedDrivers.map((d) => (
                    <Link
                      key={d.id}
                      to={`/drivers/${d.id}`}
                      className="flex items-center space-x-3 p-3 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all font-mono group"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-white/10 bg-dark-950">
                        <img src={d.imageUrl} alt={d.familyName} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-left">
                        <p className="font-display font-bold text-xs text-white group-hover:text-f1 transition-colors leading-none">
                          {d.givenName} <span className="uppercase text-white font-extrabold">{d.familyName}</span>
                        </p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-none">#{d.permanentNumber} • {d.nationality}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Constructors Match Row */}
            {matchedConstructors.length > 0 && (
              <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 glass">
                <h3 className="font-display font-semibold text-xs text-f1 uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <Layers className="w-4 h-4" />
                  <span>Matching Constructors ({matchedConstructors.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedConstructors.map((c) => (
                    <Link
                      key={c.id}
                      to={`/teams/${c.id}`}
                      className="flex items-center space-x-3 p-3 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all font-mono group"
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-dark-950 flex items-center justify-center p-1.5">
                        <img src={c.logoUrl || c.imageUrl} alt={c.name} className="w-full h-full object-contain filter" />
                      </div>
                      <div className="text-left">
                        <p className="font-display font-bold text-xs text-white group-hover:text-f1 transition-colors leading-none uppercase">
                          {c.name}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-none">{c.nationality} • {c.points} Points</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Track Circuits Match Row */}
            {matchedCircuits.length > 0 && (
              <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 glass">
                <h3 className="font-display font-semibold text-xs text-f1 uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <MapPin className="w-4 h-4" />
                  <span>Matching Track Circuits ({matchedCircuits.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedCircuits.map((ci) => (
                    <Link
                      key={ci.id}
                      to={`/circuits/${ci.id}`}
                      className="flex items-center space-x-3 p-3 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all font-mono group"
                    >
                      <div className="w-12 h-9 rounded overflow-hidden shrink-0 border border-white/10 bg-dark-950">
                        <img src={ci.imageUrl} alt={ci.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-left">
                        <p className="font-display font-bold text-xs text-white group-hover:text-f1 transition-colors leading-none">
                          {ci.name}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-none">{ci.locality}, {ci.country} • {ci.lengthKm}km</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Grands Prix Calendar match */}
            {matchedRaces.length > 0 && (
              <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 glass">
                <h3 className="font-display font-semibold text-xs text-f1 uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-white/5 pb-2">
                  <Calendar className="w-4 h-4" />
                  <span>Matching Races ({matchedRaces.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {matchedRaces.map((ra) => (
                    <Link
                      key={ra.id}
                      to={`/races/${ra.id}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-black/20 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all font-mono group"
                    >
                      <div className="text-left">
                        <span className="text-[9px] text-f1 font-extrabold uppercase tracking-wide">ROUND {ra.round}</span>
                        <p className="font-display font-bold text-xs text-white group-hover:text-f1 transition-colors leading-none mt-0.5">
                          {ra.name}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-none">{ra.season} SEASON • {new Date(ra.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                      </div>

                      <span className="text-[9px] uppercase px-2 py-0.5 font-bold rounded bg-zinc-800 text-gray-400">
                        {ra.status}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

          </div>
        ) : (
          <div className="text-center py-16 text-gray-500 font-mono">
            <HelpCircle className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-xs uppercase tracking-widest">No matching results found...</p>
            <p className="text-[10px] text-gray-600 mt-1 max-w-xs mx-auto">
              Please try searching using different terms or F1 acronyms.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
