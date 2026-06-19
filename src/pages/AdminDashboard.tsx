import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Award, Layers, MapPin, Calendar, Flame, AlertCircle, RefreshCw, FileText, ArrowRight, Calculator, Zap, Flag } from "lucide-react";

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
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-f1 animate-spin" />
        <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">LOADING ADMIN HUD TELEMETRY...</p>
      </div>
    );
  }

  return (
    <div id="admin-hub-view" className="bg-dark-950 min-h-screen text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Banner Title */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-dark-800 to-dark-900 border border-white/5 py-10 px-6 md:p-12 mb-10 shadow-xl">
          <div className="absolute top-0 right-0 w-1/3 h-full bg-f1 opacity-5 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-f1/10 text-f1 rounded-full font-mono text-[10px] uppercase font-bold tracking-widest mb-3.5">
                <Flame className="w-4 h-4" />
                <span>Admin Management Suite</span>
              </div>
              <h1 className="font-display font-black text-3xl md:text-5xl uppercase tracking-tight text-white mb-2 leading-none">
                Admin Hub
              </h1>
              <p className="text-gray-400 text-sm md:text-base font-light max-w-lg">
                Import official telemetry classification lists from the Jolpica/Ergast F1 API directly or perform manual database CRUD actions below.
              </p>
            </div>

            {/* Supabase connection indicator */}
            <div className="p-4 rounded-xl bg-black/40 border border-white/5 shrink-0 font-mono text-xs text-left max-w-xs">
              <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">Database Provider</span>
              <div className="flex items-center space-x-2 mt-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${isSupabase ? "bg-green-500" : "bg-f1 animate-pulse"}`} />
                <span className="font-bold text-white">{isSupabase ? "Cloud Supabase Bindings Active" : "Local Storage Mode"}</span>
              </div>
              <p className="text-[10px] text-gray-500 mt-2 leading-relaxed">
                {isSupabase
                  ? "Changes sync directly in real-time with your deployed Supabase instance."
                  : "Using high-fidelity client-side database backed by localStorage."}
              </p>
            </div>
          </div>
        </div>

        {/* Action Message flash */}
        {resetMessage && (
          <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 font-mono text-xs text-center mb-8 animate-pulse">
            {resetMessage}
          </div>
        )}
        {calcMessage && (
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono text-xs text-center mb-8 animate-pulse">
            {calcMessage}
          </div>
        )}

        {/* Admin Metric Overview Counters */}
        <h2 className="font-display font-bold text-lg text-white mb-4 uppercase tracking-wide">
          Database Records Counts
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          
          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Award className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Drivers</p>
            <p className="text-xl font-bold text-white mt-1">{counts.drivers}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Layers className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Teams</p>
            <p className="text-xl font-bold text-white mt-1">{counts.constructors}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <MapPin className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Circuits</p>
            <p className="text-xl font-bold text-white mt-1">{counts.circuits}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Calendar className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Races</p>
            <p className="text-xl font-bold text-white mt-1">{counts.races}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <FileText className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Results</p>
            <p className="text-xl font-bold text-white mt-1">{counts.results}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Zap className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Sprints</p>
            <p className="text-xl font-bold text-white mt-1">{counts.sprintResults}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Flag className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Qualifying</p>
            <p className="text-xl font-bold text-white mt-1">{counts.qualifying}</p>
          </div>

          <div className="p-4 rounded-xl bg-dark-900 border border-white/5 text-center font-mono">
            <Flame className="w-5 h-5 text-f1 mx-auto mb-2" />
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Banners</p>
            <p className="text-xl font-bold text-white mt-1">{counts.banners}</p>
          </div>

        </div>

        {/* Primary Pathway grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          
          {/* Card 1: API Importer */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass flex flex-col justify-between">
            <div>
              <span className="bg-f1 text-white text-[9px] font-mono font-black px-2 py-0.5 rounded uppercase font-semibold">
                IMPORT TOOL
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none">
                Jolpica / Ergast API Importer
              </h3>
              <p className="text-gray-400 text-xs font-light leading-relaxed mt-2.5">
                Fetch official real-world motorsport telemetry sets sequentially from the verified Ergast F1 network (drivers list, constructors registry, scheduled year races, podium arrays) and write directly into database schema storage.
              </p>
            </div>
            
            <Link
              to="/admin/import"
              className="mt-6 flex items-center justify-center space-x-1 bg-f1 hover:bg-f1-hover text-white text-xs font-bold py-3 px-4 rounded-xl transition-all"
            >
              <span>Launch API Importer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Card 2: CRUD Tables Manager */}
          <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass flex flex-col justify-between">
            <div>
              <span className="bg-f1 text-white text-[9px] font-mono font-black px-2 py-0.5 rounded uppercase font-semibold">
                DATABASE EDITOR
              </span>
              <h3 className="font-display font-extrabold text-xl text-white mt-3 uppercase leading-none">
                Manual CRUD Records Manager
              </h3>
              <p className="text-gray-400 text-xs font-light leading-relaxed mt-2.5">
                Manually append new Grand Prix schedules, register local circuits, update team standings scores, edit driver biographies, or purge specific entries cleanly using our structured visual editor.
              </p>
            </div>

            <Link
              to="/admin/crud"
              className="mt-6 flex items-center justify-center space-x-1 bg-white/5 hover:bg-white/10 text-white text-xs font-bold py-3 px-4 rounded-xl border border-white/10 transition-all"
            >
              <span>Open Database CRUD Manager</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>

        {/* Database Seed reset tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div className="p-6 rounded-2xl bg-dark-900 border border-blue-500/15 shadow-xl bg-gradient-to-r from-dark-900 to-blue-500/5 flex flex-col sm:flex-row items-center justify-between gap-6 font-mono">
            <div className="text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start space-x-1.5 text-blue-400 text-xs font-bold uppercase mb-2">
                <Calculator className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Points Engine</span>
              </span>
              <h4 className="font-display font-bold text-sm text-white uppercase leading-none">Recalculate Standings</h4>
              <p className="text-gray-500 text-[10px] mt-1.5 leading-relaxed max-w-lg">
                Sums points from all race results and sprint results to recompute driver and constructor totals.
              </p>
            </div>
            <button
              onClick={handleCalculateStandings}
              className="w-full sm:w-auto bg-black hover:bg-blue-600 text-white text-xs font-bold py-3 px-6 rounded-xl border border-white/10 hover:border-transparent shrink-0 hover:scale-[1.01] transition-all cursor-pointer"
            >
              Recalculate Points
            </button>
          </div>

          <div className="p-6 rounded-2xl bg-dark-900 border border-f1/15 shadow-xl bg-gradient-to-r from-dark-900 to-f1/5 flex flex-col sm:flex-row items-center justify-between gap-6 font-mono">
            <div className="text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start space-x-1.5 text-f1 text-xs font-bold uppercase mb-2">
                <AlertCircle className="w-4 h-4 text-f1 shrink-0" />
                <span>Diagnostic Utilities</span>
              </span>
              <h4 className="font-display font-bold text-sm text-white uppercase leading-none">Clear Local Storage Data</h4>
              <p className="text-gray-500 text-[10px] mt-1.5 leading-relaxed max-w-lg">
                Removes all locally cached records. Data will be fetched from Supabase on next load.
              </p>
            </div>
            <button
              onClick={handleResetData}
              className="w-full sm:w-auto bg-black hover:bg-f1 text-white text-xs font-bold py-3 px-6 rounded-xl border border-white/10 hover:border-transparent shrink-0 hover:scale-[1.01] transition-all cursor-pointer"
            >
              Clear Local Storage
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
