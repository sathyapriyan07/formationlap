import { Link } from "react-router-dom";
import { Constructor } from "../types";
import { Award, Layers, Users } from "lucide-react";

interface TeamCardProps {
  key?: string | number;
  constructor: Constructor;
}

export default function TeamCard({ constructor }: TeamCardProps) {
  return (
    <Link
      to={`/teams/${constructor.id}`}
      className="content-rail-item flex-none w-72 md:w-80 group rounded-xl bg-white/5 backdrop-blur-xl overflow-hidden border border-white/10 hover:border-white/25 hover:bg-white/10 hover:scale-[1.01] transition-all duration-300 relative"
      style={{
        boxShadow: `0 4px 20px -5px ${constructor.colorCode}25`
      }}
    >
      {/* Background Car Banner */}
      <div className="relative h-44 w-full overflow-hidden bg-black/40">
        <img
          src={constructor.imageUrl || "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=400&q=80"}
          alt={constructor.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 brightness-[0.8]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {/* Dynamic color-code visual edge */}
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: constructor.colorCode }}
        />
      </div>

      {/* Profile detail section */}
      <div className="p-5 flex flex-col justify-between bg-[#050505]/30">
        <div>
          {/* Nationality Tag */}
          <span className="inline-block bg-white/5 text-[10px] font-mono tracking-widest text-gray-400 group-hover:text-white px-2 py-0.5 rounded uppercase border border-white/5">
            {constructor.nationality}
          </span>

          <h3 className="font-display font-bold text-lg md:text-xl text-white group-hover:text-f1 transition-all mt-2 leading-snug">
            {constructor.name}
          </h3>
        </div>

        {/* Summary metric list */}
        <div className="mt-5 pt-4 border-t border-white/5 grid grid-cols-3 gap-1 text-center font-mono">
          <div>
            <p className="text-[9px] text-gray-500 uppercase tracking-wider">Points</p>
            <p className="text-sm font-bold text-white mt-0.5">{constructor.points}</p>
          </div>
          <div>
            <p className="text-[9px] text-gray-500 uppercase tracking-wider">Wins</p>
            <p className="text-sm font-semibold text-white mt-0.5">{constructor.wins}</p>
          </div>
          <div>
            <p className="text-[9px] text-gray-500 uppercase tracking-wider">Champs</p>
            <p className="text-sm font-black text-f1 mt-0.5 flex items-center justify-center space-x-0.5">
              {constructor.championships > 0 ? (
                <>
                  <Award className="w-3.5 h-3.5" />
                  <span>{constructor.championships}</span>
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
