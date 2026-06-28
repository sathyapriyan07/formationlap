import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race } from "../types";
import { Search as SearchIcon, Award, Layers, MapPin, Calendar, HelpCircle } from "lucide-react";
import PageTransition from "../components/PageTransition";
import PageShell from "../components/ui/PageShell";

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
      <PageTransition>
        <PageShell>
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <div className="w-8 h-8 border-2 border-f1-red border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-text-secondary uppercase tracking-widest">LOADING SEARCH INDEX...</p>
          </div>
        </PageShell>
      </PageTransition>
    );
  }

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
    <PageTransition>
      <PageShell>
        <div className="pt-8 lg:pt-12 pb-20">
          <div className="max-w-4xl mx-auto">
            
            <div className="text-center mb-8">
              <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2">
                Global Search
              </h1>
              <p className="text-text-secondary text-sm font-light max-w-md mx-auto">
                Search drivers, constructors, circuits, and races.
              </p>
            </div>

                <div className="border border-border bg-bg-surface p-4 mb-12">
              <div className="relative">
                <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" />
                <input
                  type="text"
                  placeholder="Search drivers, teams, circuits, races..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-bg-elevated border border-border text-text-primary pl-12 pr-4 py-3.5 font-mono text-sm outline-none transition-all duration-150 focus:border-f1-red"
                  style={{ borderRadius: 2 }}
                  autoFocus
                />
              </div>
            </div>

            {query.trim() === "" ? (
              <div className="text-center py-16 text-text-secondary">
                <HelpCircle className="w-10 h-10 text-text-secondary mx-auto mb-3" />
                <p className="text-xs uppercase tracking-widest">Enter a search term to begin...</p>
              </div>
            ) : hasAnyMatches ? (
              <div className="space-y-10">
                
                {matchedDrivers.length > 0 && (
                  <div className="border border-border bg-bg-surface">
                    <h3 className="font-display font-semibold text-xs text-f1-red uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-border pb-2 px-5 pt-5">
                      <Award className="w-4 h-4" />
                      <span>Matching Drivers ({matchedDrivers.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-5 pb-5">
                      {matchedDrivers.map((d) => (
                        <Link
                          key={d.id}
                          to={`/drivers/${d.id}`}
                          className="flex items-center space-x-3 p-3 bg-black/20 hover:bg-white/5 border border-border hover:border-white/10 transition-all group"
                        >
                          <div className="w-10 h-10 overflow-hidden shrink-0 border border-white/10 bg-bg-base">
                            <img src={d.imageUrl} alt={d.familyName} className="w-full h-full object-cover" />
                          </div>
                          <div className="text-left">
                            <p className="font-display font-bold text-xs text-white group-hover:text-f1-red transition-colors leading-none">
                              {d.givenName} <span className="uppercase text-white font-extrabold">{d.familyName}</span>
                            </p>
                            <p className="text-[10px] text-text-secondary mt-1 leading-none">#{d.permanentNumber} &bull; {d.nationalityImageUrl && <img src={d.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}{d.nationality}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {matchedConstructors.length > 0 && (
                  <div className="border border-border bg-bg-surface">
                    <h3 className="font-display font-semibold text-xs text-f1-red uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-border pb-2 px-5 pt-5">
                      <Layers className="w-4 h-4" />
                      <span>Matching Constructors ({matchedConstructors.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-5 pb-5">
                      {matchedConstructors.map((c) => (
                        <Link
                          key={c.id}
                          to={`/teams/${c.id}`}
                          className="flex items-center space-x-3 p-3 bg-black/20 hover:bg-white/5 border border-border hover:border-white/10 transition-all group"
                        >
                          <div className="w-10 h-10 overflow-hidden shrink-0 border border-white/10 flex items-center justify-center p-1.5 bg-bg-base">
                            <img src={c.logoUrl || c.imageUrl} alt={c.name} className="w-full h-full object-contain" />
                          </div>
                          <div className="text-left">
                            <p className="font-display font-bold text-xs text-white group-hover:text-f1-red transition-colors leading-none uppercase">
                              {c.name}
                            </p>
                            <p className="text-[10px] text-text-secondary mt-1 leading-none">{c.nationalityImageUrl && <img src={c.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}{c.nationality} &bull; {c.points} Points</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {matchedCircuits.length > 0 && (
                  <div className="border border-border bg-bg-surface">
                    <h3 className="font-display font-semibold text-xs text-f1-red uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-border pb-2 px-5 pt-5">
                      <MapPin className="w-4 h-4" />
                      <span>Matching Track Circuits ({matchedCircuits.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-5 pb-5">
                      {matchedCircuits.map((ci) => (
                        <Link
                          key={ci.id}
                          to={`/circuits/${ci.id}`}
                          className="flex items-center space-x-3 p-3 bg-black/20 hover:bg-white/5 border border-border hover:border-white/10 transition-all group"
                        >
                          <div className="w-12 h-9 overflow-hidden shrink-0 border border-white/10 bg-bg-base">
                            <img src={ci.imageUrl} alt={ci.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="text-left">
                            <p className="font-display font-bold text-xs text-white group-hover:text-f1-red transition-colors leading-none">
                              {ci.name}
                            </p>
                            <p className="text-[10px] text-text-secondary mt-1 leading-none">{ci.locality}, {ci.country} &bull; {ci.lengthKm}km</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {matchedRaces.length > 0 && (
                  <div className="border border-border bg-bg-surface">
                    <h3 className="font-display font-semibold text-xs text-f1-red uppercase tracking-widest mb-4 flex items-center gap-1.5 border-b border-border pb-2 px-5 pt-5">
                      <Calendar className="w-4 h-4" />
                      <span>Matching Races ({matchedRaces.length})</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-5 pb-5">
                      {matchedRaces.map((ra) => (
                        <Link
                          key={ra.id}
                          to={`/races/${ra.id}`}
                          className="flex items-center justify-between p-3 bg-black/20 hover:bg-white/5 border border-border hover:border-white/10 transition-all group"
                        >
                          <div className="text-left">
                            <span className="text-[9px] text-f1-red font-extrabold uppercase tracking-wide">ROUND {ra.round}</span>
                            <p className="font-display font-bold text-xs text-white group-hover:text-f1-red transition-colors leading-none mt-0.5">
                              {ra.name}
                            </p>
                            <p className="text-[10px] text-text-secondary mt-1 leading-none">{ra.season} SEASON &bull; {new Date(ra.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                          </div>
                          <span className="text-[9px] uppercase px-2 py-0.5 font-bold border border-white/10 text-text-secondary">
                            {ra.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="text-center py-16 text-text-secondary">
                <HelpCircle className="w-10 h-10 text-text-secondary mx-auto mb-3" />
                <p className="text-xs uppercase tracking-widest">No matching results found...</p>
                <p className="text-[10px] text-text-secondary mt-1 max-w-xs mx-auto">
                  Try searching with different terms.
                </p>
              </div>
            )}

          </div>
        </div>
      </PageShell>
    </PageTransition>
  );
}
