import { useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult } from "../types";
import { ArrowLeft, Layers, Database, Globe, CheckCircle, Code, Shield, Trophy, BarChart3, Zap } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();
const SEASON_YEARS = Array.from({ length: CURRENT_YEAR - 1950 + 2 }, (_, i) => 1950 + i).reverse();

const API_BASE = "https://api.jolpi.ca/ergast/f1";

async function fetchPaginated(baseUrl: string, appendLog: (msg: string) => void): Promise<any> {
  const limit = 1000;
  let offset = 0;
  let combinedData: any = null;

  while (true) {
    const url = `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}limit=${limit}&offset=${offset}`;
    appendLog(`  Fetching offset=${offset}...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const data = await res.json();

    if (!combinedData) {
      combinedData = data;
    } else {
      // Merge RaceTable.Races arrays
      const existingRaces = combinedData.MRData.RaceTable.Races;
      const newRaces = data.MRData.RaceTable.Races;
      for (const race of newRaces) {
        const existing = existingRaces.find((r: any) => r.round === race.round);
        if (existing) {
          // If we already have this round, merge results arrays
          existing.Results = [...(existing.Results || []), ...(race.Results || [])];
        } else {
          existingRaces.push(race);
        }
      }
    }

    const total = Number(data.MRData.total);
    offset += limit;
    if (offset >= total) break;
  }

  return combinedData;
}

export default function AdminImport() {
  const [targetSeason, setTargetSeason] = useState<number>(CURRENT_YEAR);
  const [isImporting, setIsImporting] = useState(false);
  const [importLogs, setImportLogs] = useState<string[]>([]);
  const [importStatus, setImportStatus] = useState<"idle" | "running" | "success" | "error">("idle");

  const appendLog = (msg: string) => {
    setImportLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const executeApiImport = async (type: "drivers" | "constructors" | "circuits" | "races" | "results" | "driverstandings" | "constructorstandings" | "sprint") => {
    setIsImporting(true);
    setImportStatus("running");
    setImportLogs([]);
    appendLog(`Initializing F1 API Connection for season ${targetSeason}...`);

    try {
      if (type === "drivers") {
        const url = `${API_BASE}/${targetSeason}/drivers.json`;
        appendLog(`Fetching Drivers from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Ergast API returned response failure code");
        const data = await res.json();

        const driverTable = data.MRData.DriverTable.Drivers;
        appendLog(`Received ${driverTable.length} driver profiles.`);

        for (const item of driverTable) {
          const fallback = (v: string | undefined, def: string) => v && v.trim() ? v : def;
          const givenName = fallback(item.givenName, "Unknown");
          const familyName = fallback(item.familyName, "Driver");
          const mapped: Driver = {
            id: item.driverId || `${targetSeason}_${familyName.toLowerCase()}`,
            givenName,
            familyName,
            code: item.code || familyName.substring(0, 3).toUpperCase(),
            permanentNumber: item.permanentNumber || "0",
            nationality: fallback(item.nationality, "Unknown"),
            dateOfBirth: item.dateOfBirth || "1990-01-01",
            biography: `${givenName} ${familyName} is a professional motorsport driver.`,
            imageUrl: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=400&q=80",
            featured: false,
            wins: 0,
            podiums: 0,
            poles: 0,
            championships: 0,
            points: 0
          };
          await db.saveDriver(mapped);
          appendLog(`Ingested Driver: ${mapped.givenName} ${mapped.familyName} [${mapped.code}]`);
        }
      }

      else if (type === "constructors") {
        const url = `${API_BASE}/${targetSeason}/constructors.json`;
        appendLog(`Fetching Constructors from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Ergast response failure code");
        const data = await res.json();

        const constructorTable = data.MRData.ConstructorTable.Constructors;
        appendLog(`Received ${constructorTable.length} constructors.`);

        const colors = ["#EF1A2D", "#0600EF", "#FF8000", "#27F4D2", "#229971", "#00A0DE"];

        for (const item of constructorTable) {
          const fallback = (v: string | undefined, def: string) => v && v.trim() ? v : def;
          const name = fallback(item.name, "Unknown Constructor");
          const mapped: Constructor = {
            id: item.constructorId || `team_${Date.now()}`,
            name,
            nationality: fallback(item.nationality, "Unknown"),
            biography: `${name} is an elite Grand Prix constructor.`,
            imageUrl: "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=400&q=80",
            logoUrl: "",
            colorCode: colors[Math.floor(Math.random() * colors.length)],
            featured: false,
            wins: 0,
            championships: 0,
            points: 0
          };
          await db.saveConstructor(mapped);
          appendLog(`Ingested Constructor: ${mapped.name}`);
        }
      }

      else if (type === "circuits") {
        const url = `${API_BASE}/${targetSeason}/circuits.json`;
        appendLog(`Fetching Circuits from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Ergast response failure code");
        const data = await res.json();

        const circuitsTable = data.MRData.CircuitTable.Circuits;
        appendLog(`Received ${circuitsTable.length} circuits.`);

        for (const item of circuitsTable) {
          const mapped: Circuit = {
            id: item.circuitId,
            name: item.circuitName,
            locality: item.Location.locality,
            country: item.Location.country,
            lengthKm: 5.4,
            turns: 15,
            lapRecordTime: "1:31.000",
            lapRecordHolder: "Lap Record",
            lapRecordYear: `${targetSeason}`,
            imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80",
            biography: `${item.circuitName} is a motorsport track located in ${item.Location.locality}, ${item.Location.country}. Hosts the Grand Prix events of Formula 1.`,
            featured: false
          };
          await db.saveCircuit(mapped);
          appendLog(`Ingested Circuit: ${mapped.name} [${mapped.country}]`);
        }
      }

      else if (type === "races") {
        const url = `${API_BASE}/${targetSeason}.json`;
        appendLog(`Fetching Races Calendar from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Ergast response code failure");
        const data = await res.json();

        const scheduleTable = data.MRData.RaceTable.Races;
        appendLog(`Received ${scheduleTable.length} scheduled rounds.`);

        for (const item of scheduleTable) {
          const mapped: Race = {
            id: `${targetSeason}_${item.round.padStart(2, '0')}`,
            season: targetSeason,
            round: Number(item.round),
            name: item.raceName,
            circuitId: item.Circuit.circuitId,
            date: item.date,
            time: item.time || "14:00:00Z",
            schedule: {
              qualifying: item.Qualifying?.date || item.date,
              sprint: item.Sprint?.date || undefined,
              race: item.date
            },
            featured: false,
            status: new Date(item.date).getTime() < Date.now() ? "completed" : "upcoming"
          };
          await db.saveRace(mapped);
          appendLog(`Ingested Grand Prix: ${mapped.name} (Round ${mapped.round})`);
        }
      }

      else if (type === "results") {
        const baseUrl = `${API_BASE}/${targetSeason}/results.json`;
        appendLog(`Fetching all race results from "${baseUrl}" (paginated)...`);
        const data = await fetchPaginated(baseUrl, appendLog);

        const races = data.MRData.RaceTable.Races;
        if (!races || races.length === 0) {
          throw new Error("No race results found for this season.");
        }

        appendLog(`Received results for ${races.length} race(s).`);

        let totalResults = 0;
        for (const race of races) {
          const round = String(race.round).padStart(2, "0");
          const raceId = `${targetSeason}_${round}`;
          const resultsArray = race.Results || [];

          for (const item of resultsArray) {
            const mapped: RaceResult = {
              id: `res_${raceId}_${item.position || "dnf"}_${item.Driver.driverId}`,
              raceId: raceId,
              driverId: item.Driver.driverId,
              constructorId: item.Constructor.constructorId,
              grid: Number(item.grid),
              position: item.position ? Number(item.position) : 999,
              positionText: item.positionText || "DNF",
              points: Number(item.points),
              time: item.Time?.time || "",
              status: item.status,
              fastestLapRank: item.FastestLap?.rank ? Number(item.FastestLap.rank) : undefined,
              fastestLapTime: item.FastestLap?.Time?.time,
              fastestLapSpeed: item.FastestLap?.AverageSpeed?.speed
            };
            await db.saveResult(mapped);
            totalResults++;
          }

          appendLog(`  Round ${round}: ${resultsArray.length} results for "${race.raceName}"`);
        }

        appendLog(`Ingested ${totalResults} total result rows across ${races.length} races.`);
      }

      else if (type === "driverstandings") {
        const url = `${API_BASE}/${targetSeason}/driverstandings.json`;
        appendLog(`Fetching Driver Standings from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Driver standings endpoint failure code");
        const data = await res.json();

        const standingsList = data.MRData.StandingsTable?.StandingsLists?.[0]?.DriverStandings;
        if (!standingsList || standingsList.length === 0) {
          throw new Error("No driver standings found for this season.");
        }

        appendLog(`Received ${standingsList.length} driver standings entries.`);

        const standings = standingsList.map((s: any) => ({
          driverId: s.Driver.driverId,
          points: Number(s.points),
          position: Number(s.position),
          wins: Number(s.wins)
        }));

        await db.importDriverStandings(standings);

        for (const s of standings) {
          appendLog(`  ${s.position}. ${s.driverId} — ${s.points} pts (${s.wins} wins)`);
        }

        appendLog(`Driver standings imported successfully.`);
      }

      else if (type === "constructorstandings") {
        const url = `${API_BASE}/${targetSeason}/constructorstandings.json`;
        appendLog(`Fetching Constructor Standings from "${url}"...`);
        const res = await fetch(url);
        if (!res.ok) throw new Error("Constructor standings endpoint failure code");
        const data = await res.json();

        const standingsList = data.MRData.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings;
        if (!standingsList || standingsList.length === 0) {
          throw new Error("No constructor standings found for this season.");
        }

        appendLog(`Received ${standingsList.length} constructor standings entries.`);

        const standings = standingsList.map((s: any) => ({
          constructorId: s.Constructor.constructorId,
          points: Number(s.points),
          position: Number(s.position),
          wins: Number(s.wins)
        }));

        await db.importConstructorStandings(standings);

        for (const s of standings) {
          appendLog(`  ${s.position}. ${s.constructorId} — ${s.points} pts (${s.wins} wins)`);
        }

        appendLog(`Constructor standings imported successfully.`);
      }

      else if (type === "sprint") {
        // Fetch races for the season to know rounds
        const racesUrl = `${API_BASE}/${targetSeason}.json`;
        appendLog(`Fetching race calendar from "${racesUrl}"...`);
        const racesRes = await fetch(racesUrl);
        if (!racesRes.ok) throw new Error("Failed to fetch race calendar for sprint import");
        const racesData = await racesRes.json();
        const allRaces = racesData.MRData.RaceTable.Races;

        appendLog(`Checking ${allRaces.length} rounds for sprint data...`);

        let totalSprints = 0;
        for (const race of allRaces) {
          const round = String(race.round).padStart(2, "0");
          const raceId = `${targetSeason}_${round}`;

          const sprintUrl = `${API_BASE}/${targetSeason}/${race.round}/sprint.json`;
          const sprintRes = await fetch(sprintUrl);
          if (!sprintRes.ok) continue; // no sprint this round, skip

          const sprintData = await sprintRes.json();
          const sprintRaces = sprintData.MRData.RaceTable?.Races;
          if (!sprintRaces?.[0]?.SprintResults) continue;

          const sprintResults = sprintRaces[0].SprintResults;
          for (const item of sprintResults) {
            const mapped: SprintResult = {
              id: `spr_${raceId}_${item.position || "dnf"}_${item.Driver.driverId}`,
              raceId,
              driverId: item.Driver.driverId,
              constructorId: item.Constructor.constructorId,
              grid: Number(item.grid),
              position: item.position ? Number(item.position) : 999,
              positionText: item.positionText || "DNF",
              points: Number(item.points),
              time: item.Time?.time || "",
              status: item.status
            };
            await db.saveSprintResult(mapped);
            totalSprints++;
          }

          appendLog(`  Round ${round}: ${sprintResults.length} sprint results for "${race.raceName}"`);
        }

        if (totalSprints === 0) {
          appendLog(`No sprint results found for season ${targetSeason}.`);
        } else {
          appendLog(`Ingested ${totalSprints} total sprint result rows.`);
        }
      }

      appendLog(`Batch ingestion completed successfully for ${type}!`);
      setImportStatus("success");
    } catch (err: any) {
      appendLog(`Ingestion failed: ${err.message || err}`);
      setImportStatus("error");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div id="admin-import-view" className="bg-dark-950 min-h-screen text-white pt-24 pb-20 font-mono">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        <Link to="/admin" className="inline-flex items-center space-x-2 text-xs text-gray-400 hover:text-white mb-6 uppercase tracking-wider group font-semibold">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Admin Hub</span>
        </Link>

        <div className="p-6 rounded-2xl bg-dark-900 border border-white/5 shadow-xl glass mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <span className="flex items-center space-x-1 bg-f1/10 text-f1 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded inline-block">
              <Globe className="w-3.5 h-3.5 mr-1 inline-block" />
              <span>Jolpica/Ergast API Connection</span>
            </span>
            <h1 className="font-display font-bold text-2xl text-white mt-3 uppercase tracking-tight">
              Ingest API Data
            </h1>
            <p className="text-gray-400 text-xs font-sans mt-2 tracking-wide font-light max-w-md">
              Synchronize internal database storage directly with real-world historic F1 seasons data using live, standard API JSON schemas.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-gray-500 text-xs font-sans">Season:</span>
            <select
              value={targetSeason}
              onChange={(e) => setTargetSeason(Number(e.target.value))}
              disabled={isImporting}
              className="bg-black/50 border border-white/15 text-xs text-white rounded-lg px-3 py-2 font-mono font-bold focus:outline-none focus:border-f1 disabled:opacity-40"
            >
              {SEASON_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h2 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-widest mb-4">
          Data Entities
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          
          <button
            onClick={() => executeApiImport("drivers")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Shield className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Drivers</span>
          </button>

          <button
            onClick={() => executeApiImport("constructors")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Layers className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Teams</span>
          </button>

          <button
            onClick={() => executeApiImport("circuits")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Globe className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Circuits</span>
          </button>

          <button
            onClick={() => executeApiImport("races")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Database className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Races</span>
          </button>

          <button
            onClick={() => executeApiImport("results")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <CheckCircle className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Race Results</span>
          </button>

          <button
            onClick={() => executeApiImport("sprint")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Zap className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Sprint Results</span>
          </button>

          <button
            onClick={() => executeApiImport("driverstandings")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <Trophy className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Driver Standings</span>
          </button>

          <button
            onClick={() => executeApiImport("constructorstandings")}
            disabled={isImporting}
            className="p-4 rounded-xl bg-dark-900 hover:bg-white/5 border border-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group"
          >
            <BarChart3 className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Constructor Standings</span>
          </button>

        </div>

        <div className="rounded-2xl bg-black border border-white/10 overflow-hidden shadow-2xl flex flex-col h-[400px]">
          <div className="bg-dark-900 px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-f1" />
              <span className="text-xs font-bold text-gray-300">Live Ingestion Terminal</span>
            </div>

            <div className="flex items-center space-x-1.5 font-sans">
              <span className={`w-2 h-2 rounded-full ${
                importStatus === "running" ? "bg-yellow-500 animate-pulse"
                : importStatus === "success" ? "bg-green-500"
                : importStatus === "error" ? "bg-f1"
                : "bg-gray-600"
              }`} />
              <span className="text-[10px] uppercase font-bold text-gray-400">{importStatus}</span>
            </div>
          </div>

          <div className="flex-grow p-4 overflow-y-auto font-mono text-xs text-gray-400 space-y-1 bg-[#050508] select-text">
            {importLogs.length > 0 ? (
              importLogs.map((log, index) => (
                <div key={index} className="leading-relaxed hover:bg-white/5 py-0.5 px-1 rounded transition-colors">
                  {log}
                </div>
              ))
            ) : (
              <div className="text-center py-24 text-gray-600">
                <span>TERMINAL OFFLINE. Trigger any import action above.</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
