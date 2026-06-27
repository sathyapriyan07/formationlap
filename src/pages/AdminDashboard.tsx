import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Award, Layers, MapPin, Calendar, Flame, AlertCircle, RefreshCw, FileText, ArrowRight, Calculator, Zap, Flag, Upload, Globe, Edit } from "lucide-react";

export default function AdminDashboard() {
  const [counts, setCounts] = useState({
    drivers: 0,
    constructors: 0,
    circuits: 0,
    races: 0,
    results: 0,
    sprintResults: 0,
    qualifying: 0,
    banners: 0
  });
  const [loading, setLoading] = useState(true);
  const [resetMessage, setResetMessage] = useState("");
  const [calcMessage, setCalcMessage] = useState("");
  const isSupabase = db.isSupabaseEnabled();

  const loadCounts = async () => {
    try {
      setLoading(true);
      const [dr, co, ci, ra, re, sp, qu, ba] = await Promise.all([
        db.getDrivers(),
        db.getConstructors(),
        db.getCircuits(),
        db.getRaces(),
        db.getResults(),
        db.getSprintResults(),
        db.getQualifyingResults(),
        db.getHeroBanners()
      ]);
      setCounts({
        drivers: dr.length,
        constructors: co.length,
        circuits: ci.length,
        races: ra.length,
        results: re.length,
        sprintResults: sp.length,
        qualifying: qu.length,
        banners: ba.length
      });
    } catch (err) {
      console.error("Error loading admin stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCounts();
  }, []);

  const handleResetData = async () => {
    if (confirm("Are you sure you want to clear all local storage records?")) {
      try {
        setLoading(true);
        await db.resetDatabase();
        setResetMessage("Database cleared! Reloading stats...");
        setTimeout(() => {
          loadCounts();
          setResetMessage("");
        }, 1500);
      } catch (err) {
        console.error(err);
        setResetMessage("Reset error occurred.");
      }
    }
  };

  const handleCalculateStandings = async () => {
    try {
      setCalcMessage("Calculating...");
      await db.calculateStandings();
      setCalcMessage("Points recalculated from race + sprint results!");
      loadCounts();
      setTimeout(() => setCalcMessage(""), 3000);
    } catch (err) {
      console.error(err);
      setCalcMessage("Calculation error.");
    }
  };

  if (loading && !resetMessage) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center space-y-4" style={{ backgroundColor: "#000000" }}>
        <RefreshCw className="w-8 h-8 text-f1 " />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest">LOADING ADMIN HUD...</p>
      </div>
    );
  }

  return (
    <div id="admin-hub-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="border border-white/5 py-10 px-6 md:p-12 mb-10" style={{ backgroundColor: "#111111" }}>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 border border-f1/20 text-f1 text-[10px] uppercase font-bold tracking-widest mb-3.5" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
                <Flame className="w-4 h-4" />
                <span>Admin Management Suite</span>
              </div>
              <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2 leading-none" style={{ fontFamily: "var(--font-display)" }}>
                Admin Hub
              </h1>
              <p className="text-[#A1A1AA] text-sm md:text-base font-light max-w-lg">
                Import official telemetry classification lists from the Jolpica/Ergast F1 API directly or perform manual database CRUD actions below.
              </p>
            </div>

            <div className="p-4 border border-white/5 shrink-0 text-xs text-left max-w-xs" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}>
              <span className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Database Provider</span>
              <div className="flex items-center space-x-2 mt-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${isSupabase ? "bg-green-500" : "bg-f1 animate-pulse"}`} />
                <span className="font-bold text-white">{isSupabase ? "Cloud Supabase Bindings Active" : "Local Storage Mode"}</span>
              </div>
              <p className="text-[10px] text-[#A1A1AA] mt-2 leading-relaxed">
                {isSupabase
                  ? "Changes sync directly in real-time with your deployed Supabase instance."
                  : "Using high-fidelity client-side database backed by localStorage."}
              </p>
            </div>
          </div>
        </div>

        {resetMessage && (
          <div className="p-4 border border-green-500/20 text-green-400 text-xs text-center mb-8 animate-pulse" style={{ backgroundColor: "rgba(34, 197, 94, 0.1)" }}>
            {resetMessage}
          </div>
        )}
        {calcMessage && (
          <div className="p-4 border border-blue-500/20 text-blue-400 text-xs text-center mb-8 animate-pulse" style={{ backgroundColor: "rgba(59, 130, 246, 0.1)" }}>
            {calcMessage}
          </div>
        )}

        <h2 className="font-display font-bold text-lg text-white mb-4 uppercase tracking-wide" style={{ fontFamily: "var(--font-display)" }}>
          Database Records Counts
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          
          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Award className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Drivers</p>
            <p className="text-xl font-bold text-white mt-1">{counts.drivers}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Layers className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Teams</p>
            <p className="text-xl font-bold text-white mt-1">{counts.constructors}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <MapPin className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Circuits</p>
            <p className="text-xl font-bold text-white mt-1">{counts.circuits}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Calendar className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Races</p>
            <p className="text-xl font-bold text-white mt-1">{counts.races}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <FileText className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Results</p>
            <p className="text-xl font-bold text-white mt-1">{counts.results}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Zap className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Sprints</p>
            <p className="text-xl font-bold text-white mt-1">{counts.sprintResults}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Flag className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Qualifying</p>
            <p className="text-xl font-bold text-white mt-1">{counts.qualifying}</p>
          </div>

          <div className="p-4 border border-white/5 text-center" style={{ backgroundColor: "#111111" }}>
            <Flame className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Banners</p>
            <p className="text-xl font-bold text-white mt-1">{counts.banners}</p>
          </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          
          <div className="border border-white/5 flex flex-col justify-between" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div>
              <span className="text-f1 text-[9px] font-black px-2 py-0.5 uppercase font-semibold border border-f1/30" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
                IMPORT TOOL
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>
                Jolpica / Ergast API Importer
              </h3>
              <p className="text-[#A1A1AA] text-xs font-light leading-relaxed mt-2.5">
                Fetch official real-world motorsport telemetry sets sequentially from the verified Ergast F1 network (drivers list, constructors registry, scheduled year races, podium arrays) and write directly into database schema storage.
              </p>
            </div>
            
            <Link
              to="/admin/import"
              className="mt-6 flex items-center justify-center space-x-1 bg-f1 hover:bg-f1-hover text-white text-xs font-bold py-3 px-4 transition-all rounded-sm"
            >
              <span>Launch API Importer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border border-white/5 flex flex-col justify-between" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div>
              <span className="text-f1 text-[9px] font-black px-2 py-0.5 uppercase font-semibold border border-f1/30" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
                BULK API IMPORT
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>
                Bulk Jolpica API Importer
              </h3>
              <p className="text-[#A1A1AA] text-xs font-light leading-relaxed mt-2.5">
                Select multiple entity types (drivers, teams, circuits, races, results, qualifying, sprint, standings, pitstops) and import them all at once from the Jolpica/Ergast API in dependency-safe order.
              </p>
            </div>

            <Link
              to="/admin/import"
              className="mt-6 flex items-center justify-center space-x-1 bg-f1 hover:bg-f1-hover text-white text-xs font-bold py-3 px-4 transition-all rounded-sm"
            >
              <Upload className="w-4 h-4" />
              <span>Open Bulk API Importer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border border-white/5 flex flex-col justify-between" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div>
              <span className="border border-[#22c55e]/30 text-[#22c55e] text-[9px] font-black px-2 py-0.5 uppercase font-semibold" style={{ backgroundColor: "rgba(34, 197, 94, 0.1)" }}>
                LIVE DATA
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>
                OpenF1 Live Data Explorer
              </h3>
              <p className="text-[#A1A1AA] text-xs font-light leading-relaxed mt-2.5">
                Browse Formula 1 sessions, weather, race control messages, tire stints, lap times, pit stops, and driver information fetched live from the OpenF1 API through the backend proxy.
              </p>
            </div>

            <Link
              to="/admin/openf1"
              className="mt-6 flex items-center justify-center space-x-1 bg-[#22c55e] hover:bg-[#16a34a] text-white text-xs font-bold py-3 px-4 transition-all rounded-sm"
            >
              <Globe className="w-4 h-4" />
              <span>Open OpenF1 Explorer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="border border-white/5 flex flex-col justify-between" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div>
              <span className="text-f1 text-[9px] font-black px-2 py-0.5 uppercase font-semibold border border-f1/30" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
                DATABASE
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>
                CRUD Manager
              </h3>
              <p className="text-[#A1A1AA] text-xs font-light leading-relaxed mt-2.5">
                Manually create, read, update, and delete individual database records for drivers, teams, circuits, races, results, qualifying, sprints, pit stops, and banners.
              </p>
            </div>

            <Link
              to="/admin/crud"
              className="mt-6 flex items-center justify-center space-x-1 bg-f1 hover:bg-f1-hover text-white text-xs font-bold py-3 px-4 transition-all rounded-sm"
            >
              <Edit className="w-4 h-4" />
              <span>Open CRUD Manager</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="border border-blue-500/15 flex flex-col sm:flex-row items-center justify-between gap-6" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div className="text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start space-x-1.5 text-blue-400 text-xs font-bold uppercase mb-2">
                <Calculator className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Points Engine</span>
              </span>
              <h4 className="font-display font-bold text-sm text-white uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>Recalculate Standings</h4>
              <p className="text-[#A1A1AA] text-[10px] mt-1.5 leading-relaxed max-w-lg">
                Sums points from all race results and sprint results to recompute driver and constructor totals.
              </p>
            </div>
            <button
              onClick={handleCalculateStandings}
              className="w-full sm:w-auto bg-black hover:bg-blue-600 text-white text-xs font-bold py-3 px-6 border border-white/10 hover:border-transparent shrink-0 transition-all cursor-pointer rounded-sm"
            >
              Recalculate Points
            </button>
          </div>

          <div className="border border-f1/15 flex flex-col sm:flex-row items-center justify-between gap-6" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
            <div className="text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start space-x-1.5 text-f1 text-xs font-bold uppercase mb-2">
                <AlertCircle className="w-4 h-4 text-f1 shrink-0" />
                <span>Diagnostic Utilities</span>
              </span>
              <h4 className="font-display font-bold text-sm text-white uppercase leading-none" style={{ fontFamily: "var(--font-display)" }}>Clear Local Storage Data</h4>
              <p className="text-[#A1A1AA] text-[10px] mt-1.5 leading-relaxed max-w-lg">
                Removes all locally cached records. Data will be fetched from Supabase on next load.
              </p>
            </div>
            <button
              onClick={handleResetData}
              className="w-full sm:w-auto bg-black hover:bg-f1 text-white text-xs font-bold py-3 px-6 border border-white/10 hover:border-transparent shrink-0 transition-all cursor-pointer rounded-sm"
            >
              Clear Local Storage
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
