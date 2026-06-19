import { Link } from "react-router-dom";
import { Race, Circuit } from "../types";
import { Calendar, MapPin, Flag, ChevronRight, CheckCircle2 } from "lucide-react";

interface RaceCardProps {
  key?: string | number;
  race: Race;
  circuit?: Circuit | null;
}

export default function RaceCard({ race, circuit }: RaceCardProps) {
  const isCompleted = race.status === "completed";
  const formattedDate = new Date(race.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  return (
    <Link
      to={`/races/${race.id}`}
      className="content-rail-item flex-none w-[280px] md:w-80 group rounded-xl bg-white/5 backdrop-blur-xl overflow-hidden border border-white/10 hover:border-white/25 hover:bg-white/10 hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between"
    >
      {/* Visual Header Image */}
      <div className="relative h-36 bg-black/40 overflow-hidden">
        <img
          src={circuit?.imageUrl || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80"}
          alt={race.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 brightness-[0.8]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />

        {/* Status badges */}
        <div className="absolute top-3 left-3 flex items-center space-x-2">
          <span className="bg-black/85 backdrop-blur-md text-[10px] font-mono tracking-widest text-f1 px-2.5 py-1 rounded-md font-bold uppercase border border-white/10">
            Round {race.round}
          </span>
          {isCompleted ? (
            <span className="bg-zinc-800/80 backdrop-blur-md text-[9px] font-mono tracking-wider text-green-400 px-2 py-1 rounded-md font-semibold uppercase flex items-center space-x-1 border border-white/10">
              <CheckCircle2 className="w-3 h-3 text-green-400" />
              <span>Finished</span>
            </span>
          ) : (
            <span className="bg-f1/90 backdrop-blur-md text-[9px] font-mono tracking-wider text-white px-2 py-1 rounded-md font-bold uppercase animate-pulse border border-f1/30">
              Upcoming
            </span>
          )}
        </div>
      </div>

      {/* Main Core Info */}
      <div className="p-5 flex-grow flex flex-col justify-between bg-[#050505]/30">
        <div>
          <div className="flex items-center space-x-1 text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-f1" />
            <span>{formattedDate}</span>
          </div>

          <h3 className="font-display font-semibold text-base md:text-lg text-white group-hover:text-f1 transition-colors leading-tight">
            {race.name}
          </h3>

          <div className="flex items-center space-x-1 text-xs text-gray-500 mt-2 font-light">
            <MapPin className="w-3 h-3 text-gray-500 shrink-0" />
            <span className="truncate">
              {circuit ? `${circuit.locality}, ${circuit.country}` : "Location pending"}
            </span>
          </div>
        </div>

        {/* View Details Clicker Link */}
        <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono font-medium text-gray-400 group-hover:text-white transition-colors">
          <span>Explore GP Stats</span>
          <ChevronRight className="w-4 h-4 text-f1 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </Link>
  );
}
