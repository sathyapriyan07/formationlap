import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor } from "../types";
import { Trophy, Award, RefreshCw, Users, Building2, Medal, MapPin } from "lucide-react";

export default function Standings() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"drivers" | "constructors">("drivers");

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const [d, c] = await Promise.all([
          db.getDrivers(),
          db.getConstructors()
        ]);
        setDrivers(d.sort((a, b) => (a.position || 999) - (b.position || 999)));
        setConstructors(c.sort((a, b) => (a.position || 999) - (b.position || 999)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING STANDINGS...</p>
      </div>
    );
  }

  return (
    <div className="bg-dark-950 min-h-screen text-white pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-f1/10 text-f1 rounded-full font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5">
            <Trophy className="w-4 h-4" />
            <span>Championship Standings</span>
          </div>
          <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2 leading-none">
            Standings
          </h1>
          <p className="text-gray-400 text-sm font-light max-w-lg mt-2">
            Current classification for the FIA Formula One World Championship.
          </p>
        </div>

        <div className="flex space-x-1 bg-black/40 rounded-xl p-1 border border-white/5 mb-8 w-fit">
          <button
            onClick={() => setTab("drivers")}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              tab === "drivers" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Drivers</span>
          </button>
          <button
            onClick={() => setTab("constructors")}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              tab === "constructors" ? "bg-f1 text-white" : "text-gray-400 hover:text-white"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Constructors</span>
          </button>
        </div>

        {tab === "drivers" && (
          <div className="rounded-2xl bg-dark-900 border border-white/5 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider">
                    <th className="py-4 px-4 w-12 text-center">Pos</th>
                    <th className="py-4 px-3">Driver</th>
                    <th className="py-4 px-3">Nationality</th>
                    <th className="py-4 px-3 text-center">Wins</th>
                    <th className="py-4 px-3 text-center">Podiums</th>
                    <th className="py-4 px-3 text-center">Poles</th>
                    <th className="py-4 px-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {drivers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-gray-500">
                        No driver data imported yet.
                      </td>
                    </tr>
                  )}
                  {drivers.map((driver, i) => (
                    <tr key={driver.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                          i === 0 ? "bg-yellow-500/20 text-yellow-500" :
                          i === 1 ? "bg-gray-400/20 text-gray-300" :
                          i === 2 ? "bg-amber-700/20 text-amber-600" :
                          "text-gray-500"
                        }`}>
                          {driver.position || i + 1}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        <Link to={`/drivers/${driver.id}`} className="flex items-center space-x-3 group">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-dark-950 shrink-0">
                            <img src={driver.imageUrl} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />
                          </div>
                          <div>
                            <span className="font-display font-bold text-sm text-white group-hover:text-f1 transition-colors">
                              {driver.givenName} {driver.familyName}
                            </span>
                            <span className="block text-[10px] text-gray-500 uppercase tracking-wider">{driver.code}</span>
                          </div>
                        </Link>
                      </td>
                      <td className="py-4 px-3 text-gray-400">{driver.nationality}</td>
                      <td className="py-4 px-3 text-center font-bold text-white">{driver.wins}</td>
                      <td className="py-4 px-3 text-center font-bold text-white">{driver.podiums}</td>
                      <td className="py-4 px-3 text-center font-bold text-white">{driver.poles}</td>
                      <td className="py-4 px-4 text-right">
                        <span className="text-f1 font-black text-sm">{driver.points}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "constructors" && (
          <div className="rounded-2xl bg-dark-900 border border-white/5 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-gray-500 uppercase tracking-wider">
                    <th className="py-4 px-4 w-12 text-center">Pos</th>
                    <th className="py-4 px-3">Constructor</th>
                    <th className="py-4 px-3">Nationality</th>
                    <th className="py-4 px-3 text-center">Wins</th>
                    <th className="py-4 px-3 text-center">Poles</th>
                    <th className="py-4 px-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {constructors.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-gray-500">
                        No constructor data imported yet.
                      </td>
                    </tr>
                  )}
                  {constructors.map((c, i) => (
                    <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                          i === 0 ? "bg-yellow-500/20 text-yellow-500" :
                          i === 1 ? "bg-gray-400/20 text-gray-300" :
                          i === 2 ? "bg-amber-700/20 text-amber-600" :
                          "text-gray-500"
                        }`}>
                          {c.position || i + 1}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        <Link to={`/teams/${c.id}`} className="flex items-center space-x-3 group">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.colorCode }} />
                          <span className="font-display font-bold text-sm text-white group-hover:text-f1 transition-colors">
                            {c.name}
                          </span>
                        </Link>
                      </td>
                      <td className="py-4 px-3 text-gray-400">{c.nationality}</td>
                      <td className="py-4 px-3 text-center font-bold text-white">{c.wins}</td>
                      <td className="py-4 px-3 text-center font-bold text-white">{c.poles || 0}</td>
                      <td className="py-4 px-4 text-right">
                        <span className="text-f1 font-black text-sm">{c.points}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
