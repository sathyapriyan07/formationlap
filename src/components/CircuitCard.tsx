import { Link } from "react-router-dom";
import { Circuit } from "../types";
import { MapPin, Zap } from "lucide-react";

interface CircuitCardTopWinner {
  name: string;
  wins: number;
}

interface CircuitCardTopTeam {
  name: string;
  wins: number;
  logoUrl?: string;
}

interface CircuitCardProps {
  circuit: Circuit;
  topWinner?: CircuitCardTopWinner;
  topTeam?: CircuitCardTopTeam;
  className?: string;
}

const countryFlags: Record<string, string> = {
  "Australia": "🇦🇺", "Austria": "🇦🇹", "Azerbaijan": "🇦🇿", "Bahrain": "🇧🇭",
  "Belgium": "🇧🇪", "Brazil": "🇧🇷", "Canada": "🇨🇦", "China": "🇨🇳",
  "Denmark": "🇩🇰", "Finland": "🇫🇮", "France": "🇫🇷", "Germany": "🇩🇪",
  "Hungary": "🇭🇺", "India": "🇮🇳", "Italy": "🇮🇹", "Japan": "🇯🇵",
  "Malaysia": "🇲🇾", "Mexico": "🇲🇽", "Monaco": "🇲🇨", "Morocco": "🇲🇦",
  "Netherlands": "🇳🇱", "New Zealand": "🇳🇿", "Poland": "🇵🇱", "Portugal": "🇵🇹",
  "Qatar": "🇶🇦", "Russia": "🇷🇺", "Saudi Arabia": "🇸🇦", "Singapore": "🇸🇬",
  "South Africa": "🇿🇦", "South Korea": "🇰🇷", "Spain": "🇪🇸", "Sweden": "🇸🇪",
  "Switzerland": "🇨🇭", "Turkey": "🇹🇷", "UAE": "🇦🇪", "UK": "🇬🇧",
  "United Arab Emirates": "🇦🇪", "United Kingdom": "🇬🇧", "USA": "🇺🇸",
  "United States": "🇺🇸", "Abu Dhabi": "🇦🇪", "Europe": "🇪🇺",
};

function getFlag(country: string): string {
  return countryFlags[country] || "🏁";
}

export default function CircuitCard({ circuit, topWinner, topTeam, className = "" }: CircuitCardProps) {
  return (
    <Link
      to={`/circuits/${circuit.id}`}
      className={`content-rail-item flex-none w-64 md:w-72 group flex flex-col overflow-hidden border border-border bg-[#111111] transition-colors duration-150 hover:border-f1-red ${className}`}
    >
      <div className="relative h-36 overflow-hidden bg-black">
        <img
          src={circuit.imageUrl}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ filter: "brightness(0.55)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

        <div className="absolute top-3 right-3 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 flex items-center gap-1 bg-black/75 text-f1-red border border-f1-red rounded-none font-display">
          <span style={{ fontSize: 12 }}>{getFlag(circuit.country)}</span>
          <span>{circuit.country}</span>
        </div>

        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <MapPin className="w-3 h-3 shrink-0 text-f1-red" />
          <span className="text-[10px] font-medium text-text-secondary">
            {circuit.locality}
          </span>
        </div>
      </div>

      <div className="p-4 flex-grow flex flex-col justify-between">
        <h3 className="text-base font-black uppercase text-white leading-tight tracking-tight font-display">
          {circuit.name}
        </h3>

        <div className="mt-3 pt-3 grid grid-cols-2 gap-3 border-t border-border">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-f1-red" />
            <div>
              <p className="text-[9px] uppercase tracking-wider text-text-tertiary">
                Length
              </p>
              <p className="text-[11px] font-black text-white font-display">
                {circuit.lengthKm} km
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 shrink-0 text-f1-red" />
            <div>
              <p className="text-[9px] uppercase tracking-wider text-text-tertiary">
                Turns
              </p>
              <p className="text-[11px] font-black text-white font-display">
                {circuit.turns}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-[9px] uppercase tracking-widest font-bold mb-1 text-text-tertiary font-display">
            Most Successful Driver
          </p>
          <div className="flex items-center justify-between">
            <span className="text-[11px] truncate max-w-[140px] text-text-secondary">
              {topWinner ? topWinner.name : "\u2014"}
            </span>
            <span className="text-[12px] font-black tabular-nums text-f1-red font-display">
              {topWinner ? `${topWinner.wins} ${topWinner.wins === 1 ? "win" : "wins"}` : "\u2014"}
            </span>
          </div>
        </div>

        <div className="mt-2">
          <p className="text-[9px] uppercase tracking-widest font-bold mb-1 text-text-tertiary font-display">
            Most Successful Team
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate max-w-[140px]">
              {topTeam?.logoUrl && (
                <img src={topTeam.logoUrl} alt="" className="w-4 h-4 object-contain shrink-0" />
              )}
              <span className="text-[11px] truncate text-text-secondary">
                {topTeam ? topTeam.name : "\u2014"}
              </span>
            </div>
            <span className="text-[12px] font-black tabular-nums shrink-0 text-f1-red font-display">
              {topTeam ? `${topTeam.wins} ${topTeam.wins === 1 ? "win" : "wins"}` : "\u2014"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
