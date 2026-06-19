import { Link } from "react-router-dom";
import { Driver } from "../types";
import { Trophy, Compass } from "lucide-react";

interface DriverCardProps {
  key?: string | number;
  driver: Driver;
  teamColor?: string;
  teamName?: string;
}

export default function DriverCard({ driver, teamColor = "#EF1A2D", teamName = "Unknown Team" }: DriverCardProps) {
  return (
    <Link
      to={`/drivers/${driver.id}`}
      className="content-rail-item flex-none w-64 md:w-72 group rounded-xl bg-white/5 backdrop-blur-xl overflow-hidden border border-white/10 hover:border-white/25 hover:bg-white/10 hover:scale-[1.01] hover:shadow-2xl transition-all duration-300 relative"
    >
      <div className="relative h-72 w-full overflow-hidden bg-black/40">
        {/* Driver Portrait Image */}
        <img
          src={driver.imageUrl || "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=400&q=80"}
          alt={`${driver.givenName} ${driver.familyName}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 brightness-[0.85]"
        />

        {/* Ambient Darkened Bottom Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {/* Driver Number Badge */}
        <div className="absolute top-3 right-3 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded font-mono font-bold text-xs text-white/90 border border-white/10">
          #{driver.permanentNumber}
        </div>

        {/* Driver Code Stamp */}
        <div className="absolute bottom-1 right-3 font-display font-black text-7xl text-white/5 opacity-10 pointer-events-none tracking-tighter uppercase whitespace-nowrap">
          {driver.code}
        </div>

        {/* Nationality Icon tag */}
        <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded text-[10px] font-mono tracking-wider font-light uppercase text-white/75 flex items-center space-x-1 border border-white/10">
          <Compass className="w-3 h-3 text-f1" />
          <span>{driver.nationality}</span>
        </div>
      </div>

      {/* Driver metadata panel */}
      <div className="p-5 relative bg-[#050505]/30">
        {/* Dynamic colored accent light-bar on hover */}
        <div
          className="absolute top-0 left-0 right-0 h-0.5 transition-all duration-300 scale-x-0 group-hover:scale-x-100"
          style={{ backgroundColor: teamColor || "#EF1A2D" }}
        />

        <p
          className="text-[10px] font-mono tracking-widest uppercase mb-1 font-semibold"
          style={{ color: teamColor || "#9ca3af" }}
        >
          {teamName}
        </p>

        <h3 className="font-display font-bold text-lg text-white group-hover:text-f1 transition-colors leading-tight">
          {driver.givenName}{" "}
          <span className="uppercase text-white font-extrabold">{driver.familyName}</span>
        </h3>

        {/* Statistics grids */}
        <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-3 gap-1 text-center font-mono">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Points</p>
            <p className="text-sm font-bold text-white mt-0.5">{driver.points}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Podiums</p>
            <p className="text-sm font-semibold text-white mt-0.5">{driver.podiums}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Titles</p>
            <p className="text-xs font-black text-f1 mt-1 flex items-center justify-center space-x-0.5">
              {driver.championships > 0 ? (
                <>
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{driver.championships}</span>
                </>
              ) : (
                <span className="text-gray-600 font-bold">-</span>
              )}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
