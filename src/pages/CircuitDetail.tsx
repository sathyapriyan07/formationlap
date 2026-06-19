import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Circuit, Race } from "../types";
import { Compass, Zap, MapPin, Award, Calendar, RefreshCw, AlertTriangle, ArrowLeft } from "lucide-react";

// Professional curated SVG outlines for famous F1 circuits to show in user interface
const CIRCUIT_SVGS: Record<string, string> = {
  monaco: `<svg viewBox="0 0 400 200" className="w-full h-44 stroke-f1 fill-none stroke-[3] stroke-linecap-round" xmlns="http://www.w3.org/2000/svg">
    <path d="M 50,150 L 50,60 C 50,50 65,35 90,40 L 140,50 C 160,55 180,45 190,30 L 205,10 C 215,2 235,10 240,25 L 250,70 C 255,85 270,95 290,95 L 350,95 C 375,95 385,120 370,135 L 320,180 C 300,195 270,180 260,165 L 240,140 C 230,125 210,120 190,130 L 150,150 C 130,160 100,160 80,150 L 50,150 Z" />
    <circle cx="50" cy="150" r="5" fill="#EF1A2D" />
    <text x="35" y="170" fill="#9ca3af" font-family="monospace" font-size="10">START/FINISH</text>
  </svg>`,
  silverstone: `<svg viewBox="0 0 400 250" className="w-full h-44 stroke-f1 fill-none stroke-[3] stroke-linecap-round" xmlns="http://www.w3.org/2000/svg">
    <path d="M 100,200 L 70,140 C 60,120 75,90 100,85 L 180,70 C 205,65 220,40 215,20 C 210,5 235,-5 250,15 L 310,95 C 330,120 360,130 380,115 C 395,105 405,125 390,140 L 320,210 C 300,230 270,230 250,215 L 200,180 C 185,170 160,180 150,200 L 100,200 Z" />
    <circle cx="100" cy="200" r="5" fill="#EF1A2D" />
    <text x="85" y="220" fill="#9ca3af" font-family="monospace" font-size="10">START/FINISH</text>
  </svg>`,
  monza: `<svg viewBox="0 0 400 150" className="w-full h-44 stroke-f1 fill-none stroke-[3] stroke-linecap-round" xmlns="http://www.w3.org/2000/svg">
    <path d="M 50,100 L 320,100 C 355,100 375,75 350,60 C 330,50 310,60 290,60 L 120,60 C 100,60 80,40 60,20 C 45,5 30,15 35,40 L 50,100 Z" />
    <circle cx="50" cy="100" r="5" fill="#EF1A2D" />
    <text x="35" y="120" fill="#9ca3af" font-family="monospace" font-size="10">START/FINISH</text>
  </svg>`,
  spa: `<svg viewBox="0 0 400 250" className="w-full h-44 stroke-f1 fill-none stroke-[3] stroke-linecap-round" xmlns="http://www.w3.org/2000/svg">
    <path d="M 80,220 L 50,160 C 40,140 55,110 80,100 L 150,80 C 170,75 180,60 175,40 C 170,20 195,10 210,30 L 280,135 C 300,160 330,150 350,130 L 370,110 L 380,135 L 330,200 C 310,225 270,225 240,205 L 180,165 C 160,150 130,165 120,190 L 80,220 Z" />
    <circle cx="80" cy="220" r="5" fill="#EF1A2D" />
    <text x="65" y="240" fill="#9ca3af" font-family="monospace" font-size="10">START/FINISH</text>
  </svg>`
};

const DEFAULT_CIRCUIT_SVG = `<svg viewBox="0 0 400 200" className="w-full h-44 stroke-f1 fill-none stroke-[2] stroke-dasharray-[4] stroke-linecap-round" xmlns="http://www.w3.org/2000/svg">
  <rect x="50" y="40" width="300" height="120" rx="30" />
  <circle cx="200" cy="160" r="4" fill="#EF1A2D" />
  <text x="165" y="180" fill="#6b7280" font-family="monospace" font-size="10">STANDARD TEST REGION</text>
</svg>`;

export default function CircuitDetail() {
  const { id } = useParams<{ id: string }>();
  const [circuit, setCircuit] = useState<Circuit | null>(null);
  const [races, setRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCircuitData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedCircuit, loadedRaces] = await Promise.all([
          db.getCircuit(id),
          db.getRaces()
        ]);
        if (loadedCircuit) {
          setCircuit(loadedCircuit);
        }
        setRaces(loadedRaces.filter((r) => r.circuitId === id));
      } catch (err) {
        console.error("Error loading circuit details page:", err);
      } finally {
        setLoading(false);
      }
    }
    loadCircuitData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING GPS GEOMETRY...</p>
      </div>
    );
  }

  if (!circuit) {
    return (
      <div className="min-h-screen bg-dark-950 text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16 rounded-2xl bg-dark-900 border border-white/5 shadow-2xl">
          <AlertTriangle className="w-12 h-12 text-f1 mx-auto mb-4" />
          <h1 className="font-display font-bold text-xl uppercase mb-2">Circuit Not Found</h1>
          <p className="text-gray-400 text-sm mb-6">The requested track parameters can't be matched with stored database records.</p>
          <Link to="/circuits" className="bg-f1 text-white text-xs font-bold px-6 py-3 rounded-xl uppercase">
            Return to Circuit List
          </Link>
        </div>
      </div>
    );
  }

  const activeLayoutSvg = CIRCUIT_SVGS[circuit.id] || DEFAULT_CIRCUIT_SVG;

  return (
    <div id="circuit-detail-view" className="bg-dark-950 min-h-screen text-white pt-20 pb-20">
      
      {/* Cover Header */}
      <div className="relative w-full h-[35vh] md:h-[48vh] overflow-hidden bg-dark-950 flex items-end">
        <img
          src={circuit.imageUrl}
          alt={circuit.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.22] contrast-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/45 to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-dark-950 to-transparent z-10" />

        <div className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <Link to="/circuits" className="inline-flex items-center space-x-1 text-[10px] font-mono text-gray-400 hover:text-white mb-2.5 uppercase tracking-widest">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Circuit List</span>
            </Link>
            <h1 className="font-display text-2xl md:text-5xl font-black text-white leading-none tracking-tight uppercase">
              {circuit.name}
            </h1>
            <p className="text-xs font-mono tracking-widest text-f1 uppercase mt-3 flex items-center gap-1.5 font-semibold">
              <MapPin className="w-4 h-4 text-f1" />
              <span>{circuit.locality}, {circuit.country}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Specs / SVGs */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Curated Vector Track Outline */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass text-center">
            <h3 className="font-display font-semibold text-xs uppercase text-gray-400 tracking-wider mb-5 pb-2 border-b border-white/5 text-left">
              Physical Track Geometry Map
            </h3>

            {/* Inline Vector Map rendering */}
            <div
              className="py-4 px-2 bg-black/40 rounded-xl border border-white/5 flex items-center justify-center overflow-hidden"
              dangerouslySetInnerHTML={{ __html: activeLayoutSvg }}
            />
          </div>

          {/* Core Specifications parameters details */}
          <div className="p-5 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-xs uppercase text-gray-400 tracking-wider mb-5 pb-2 border-b border-white/5">
              Technical Class specifications
            </h3>

            <div className="grid grid-cols-2 gap-4 text-center font-mono">
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Compass className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Circuit Length</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.lengthKm} KM</span>
              </div>

              <div className="p-3 bg-black/40 border border-white/5 rounded-xl flex flex-col justify-center items-center">
                <Zap className="w-5 h-5 text-f1 mb-1" />
                <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none">Official Corners</span>
                <span className="text-base font-black text-white mt-1.5 leading-none">{circuit.turns} Turns</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/5 font-mono text-xs text-gray-400">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest leading-none font-bold block mb-2">Speed Lap Record</span>
              <div className="flex justify-between py-1">
                <span>Record Time:</span>
                <span className="text-white font-bold">{circuit.lapRecordTime}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Set By:</span>
                <span className="text-white font-semibold">{circuit.lapRecordHolder}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Set Year:</span>
                <span className="text-white font-semibold">{circuit.lapRecordYear}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Narrative Biography & Host races */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* History Narrative and Biography */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-bold text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Circuit History & Heritage
            </h3>
            <p className="text-sm font-light text-gray-300 leading-relaxed tracking-wider">
              {circuit.biography}
            </p>
          </div>

          {/* Schedule hosted results */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass">
            <h3 className="font-display font-medium text-sm uppercase text-gray-400 tracking-wider mb-4 pb-2 border-b border-white/5">
              Grands Prix Hosted
            </h3>

            {races.length > 0 ? (
              <div className="space-y-3 font-mono text-xs">
                {races.map((rc) => {
                  const isCompleted = rc.status === "completed";

                  return (
                    <Link
                      key={rc.id}
                      to={`/races/${rc.id}`}
                      className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-left"
                    >
                      <div>
                        <span className="text-[9px] text-f1 font-bold uppercase tracking-widest">ROUND {rc.round}</span>
                        <h4 className="font-display font-semibold text-sm text-white mt-0.5">{rc.name}</h4>
                        <p className="text-[10px] text-gray-500 mt-1">{new Date(rc.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                      </div>

                      <span className={`text-[10px] uppercase px-2.5 py-1 rounded font-bold ${
                        isCompleted ? "bg-zinc-850 text-gray-400 border border-white/5" : "bg-f1 text-white border border-f1/20 animate-pulse"
                      }`}>
                        {rc.status}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-xs font-mono">No actively scheduled races mapped to this track venue.</p>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
