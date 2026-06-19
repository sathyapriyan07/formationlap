import { Link } from "react-router-dom";
import { Circuit } from "../types";
import { Compass, Zap, MapPin } from "lucide-react";

interface CircuitCardProps {
  key?: string | number;
  circuit: Circuit;
}

export default function CircuitCard({ circuit }: CircuitCardProps) {
  return (
    <Link
      to={`/circuits/${circuit.id}`}
      className="content-rail-item flex-none w-72 md:w-80 group rounded-xl bg-white/5 backdrop-blur-xl overflow-hidden border border-white/10 hover:border-white/25 hover:bg-white/10 hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between"
    >
      {/* Background Track Banner */}
      <div className="relative h-40 bg-black/40 overflow-hidden">
        <img
          src={circuit.imageUrl || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80"}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 brightness-[0.8] scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />

        {/* Locality Tag Overlay */}
        <div className="absolute bottom-3 left-3 flex items-center space-x-1.5 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-md text-[10px] font-mono tracking-wider font-light text-white/90 border border-white/10">
          <MapPin className="w-3.5 h-3.5 text-f1 shrink-0" />
          <span>{circuit.locality}, {circuit.country}</span>
        </div>
      </div>

      {/* Primary Details Panel */}
      <div className="p-5 flex-grow flex flex-col justify-between bg-[#050505]/30">
        <div>
          <h3 className="font-display font-bold text-base md:text-lg text-white group-hover:text-f1 transition-colors leading-tight">
            {circuit.name}
          </h3>

          {/* Rapid Metrics Grid */}
          <div className="mt-4 grid grid-cols-2 gap-3 pb-3 border-b border-white/5">
            <div className="flex items-center space-x-2">
              <Compass className="w-4 h-4 text-f1 shrink-0" />
              <div>
                <p className="text-[9px] text-gray-500 uppercase tracking-wider leading-none">Length</p>
                <p className="text-sm font-semibold text-white mt-1 leading-none">{circuit.lengthKm} KM</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Zap className="w-4 h-4 text-f1 shrink-0" />
              <div>
                <p className="text-[9px] text-gray-500 uppercase tracking-wider leading-none">Total Corners</p>
                <p className="text-sm font-semibold text-white mt-1 leading-none">{circuit.turns} Turns</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lap Record holder indicator */}
        <div className="mt-4">
          <p className="text-[9px] text-gray-500 uppercase tracking-widest leading-none font-mono">Lap Record Holder</p>
          <div className="flex items-center justify-between mt-1 font-mono">
            <span className="text-xs font-medium text-gray-300 truncate max-w-[140px]">{circuit.lapRecordHolder}</span>
            <span className="text-xs font-bold text-f1">{circuit.lapRecordTime}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
