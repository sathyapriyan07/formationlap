#!/usr/bin/env node
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const { byName, byId } = JSON.parse(readFileSync(join(__dirname, "../src/data/team-colors.json"), "utf8"));
const NAME_KEYS = Object.keys(byName).sort((a, b) => b.length - a.length);

function normalizeTeamName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function getTeamColor(constructorId, name) {
  const id = constructorId.toLowerCase();
  if (byId[id]) return byId[id];
  const normalized = normalizeTeamName(name);
  if (byName[normalized]) return byName[normalized];
  for (const key of NAME_KEYS) {
    if (normalized.includes(key)) return byName[key];
  }
  return "#FFFFFF";
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment/.env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const API_BASE = "https://api.jolpi.ca/ergast/f1";
const CURRENT_YEAR = new Date().getFullYear();
const season = Number(process.argv[2]) || CURRENT_YEAR;
const typeFilter = process.argv[3]; // optional: drivers, constructors, etc.

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function upsert(table, rows) {
  if (rows.length === 0) return;
  const { error } = await supabase.from(table).upsert(rows);
  if (error) throw new Error(`Supabase upsert error on ${table}: ${error.message}`);
}

async function fetchAll(url) {
  const allRaces = [];
  let offset = 0;
  let combined = null;
  while (true) {
    const u = `${url}${url.includes("?") ? "&" : "?"}limit=1000&offset=${offset}`;
    process.stdout.write(`  offset=${offset}... `);
    const data = await fetchJson(u);
    if (!combined) {
      combined = data;
    } else {
      for (const race of data.MRData.RaceTable.Races) {
        const existing = combined.MRData.RaceTable.Races.find(r => r.round === race.round);
        if (existing) {
          for (const key of ["Results", "SprintResults", "QualifyingResults"]) {
            if (race[key]) existing[key] = [...(existing[key] || []), ...race[key]];
          }
        } else {
          combined.MRData.RaceTable.Races.push(race);
        }
      }
    }
    const total = Number(data.MRData.total);
    const retOff = Number(data.MRData.offset);
    const pageSize = data.MRData.RaceTable.Races.reduce((c, race) => {
      return c + (race.Results?.length || 0) + (race.SprintResults?.length || 0) + (race.QualifyingResults?.length || 0);
    }, 0);
    offset = retOff + pageSize;
    if (offset >= total || pageSize === 0) break;
  }
  return combined;
}

async function importDrivers() {
  console.log(`\n--- Drivers (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}/drivers.json`);
  const drivers = data.MRData.DriverTable.Drivers;
  const rows = drivers.map(item => {
    const fb = (v, def) => v && v.trim() ? v : def;
    const gn = fb(item.givenName, "Unknown");
    const fn = fb(item.familyName, "Driver");
    return {
      id: item.driverId || `${season}_${fn.toLowerCase()}`,
      givenName: gn,
      familyName: fn,
      code: item.code || fn.substring(0, 3).toUpperCase(),
      permanentNumber: item.permanentNumber || "0",
      nationality: fb(item.nationality, "Unknown"),
      dateOfBirth: item.dateOfBirth || "1990-01-01",
      biography: `${gn} ${fn} is a professional motorsport driver.`,
      imageUrl: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=400&q=80",
      featured: false,
      wins: 0, podiums: 0, poles: 0, championships: 0, points: 0
    };
  });
  await upsert("drivers", rows);
  console.log(`  Imported ${rows.length} drivers`);
}

async function importConstructors() {
  console.log(`\n--- Constructors (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}/constructors.json`);
  const constructors = data.MRData.ConstructorTable.Constructors;
  const rows = constructors.map(item => {
    const fb = (v, def) => v && v.trim() ? v : def;
    const name = fb(item.name, "Unknown Constructor");
    return {
      id: item.constructorId || `team_${Date.now()}`,
      name,
      nationality: fb(item.nationality, "Unknown"),
      biography: `${name} is an elite Grand Prix constructor.`,
      imageUrl: "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=400&q=80",
      logoUrl: "", colorCode: getTeamColor(item.constructorId, name),
      featured: false, wins: 0, poles: 0, championships: 0, points: 0
    };
  });
  await upsert("constructors", rows);
  console.log(`  Imported ${rows.length} constructors`);
}

async function importCircuits() {
  console.log(`\n--- Circuits (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}/circuits.json`);
  const circuits = data.MRData.CircuitTable.Circuits;
  const rows = circuits.map(item => ({
    id: item.circuitId,
    name: item.circuitName,
    locality: item.Location.locality,
    country: item.Location.country,
    lengthKm: 5.4, turns: 15,
    lapRecordTime: "1:31.000", lapRecordHolder: "Lap Record",
    lapRecordYear: `${season}`,
    imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80",
    biography: `${item.circuitName} is a motorsport track located in ${item.Location.locality}, ${item.Location.country}.`,
    featured: false
  }));
  await upsert("circuits", rows);
  console.log(`  Imported ${rows.length} circuits`);
}

async function importRaces() {
  console.log(`\n--- Races (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}.json`);
  const races = data.MRData.RaceTable.Races;
  const rows = races.map(item => ({
    id: `${season}_${item.round.padStart(2, "0")}`,
    season,
    round: Number(item.round),
    name: item.raceName,
    circuitId: item.Circuit.circuitId,
    date: item.date,
    time: item.time || "14:00:00Z",
    schedule: { qualifying: item.Qualifying?.date || item.date, sprint: item.Sprint?.date, race: item.date },
    featured: false,
    status: new Date(item.date).getTime() < Date.now() ? "completed" : "upcoming"
  }));
  await upsert("races", rows);
  console.log(`  Imported ${rows.length} races`);
}

async function importResults() {
  console.log(`\n--- Race Results (${season}) ---`);
  const data = await fetchAll(`${API_BASE}/${season}/results.json`);
  const races = data.MRData.RaceTable.Races;
  if (!races || races.length === 0) { console.log("  No results found"); return; }
  let count = 0;
  for (const race of races) {
    const round = String(race.round).padStart(2, "0");
    const raceId = `${season}_${round}`;
    const resultsArray = race.Results || [];
    const rows = resultsArray.map(item => ({
      id: `res_${raceId}_${item.position || "dnf"}_${item.Driver.driverId}`,
      raceId, driverId: item.Driver.driverId, constructorId: item.Constructor.constructorId,
      grid: Number(item.grid), position: item.position ? Number(item.position) : 999,
      positionText: item.positionText || "DNF", points: Number(item.points),
      time: item.Time?.time || "", status: item.status,
      fastestLapRank: item.FastestLap?.rank ? Number(item.FastestLap.rank) : undefined,
      fastestLapTime: item.FastestLap?.Time?.time,
      fastestLapSpeed: item.FastestLap?.AverageSpeed?.speed
    }));
    if (rows.length) { await upsert("results", rows); count += rows.length; }
  }
  console.log(`  Imported ${count} results across ${races.length} races`);
}

async function importSprints() {
  console.log(`\n--- Sprint Results (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}.json`);
  const allRaces = data.MRData.RaceTable.Races;
  let count = 0;
  for (const race of allRaces) {
    const round = String(race.round).padStart(2, "0");
    const raceId = `${season}_${round}`;
    let sprintData;
    try { sprintData = await fetchJson(`${API_BASE}/${season}/${race.round}/sprint.json`); } catch { continue; }
    const sprintRaces = sprintData.MRData.RaceTable?.Races;
    if (!sprintRaces?.[0]?.SprintResults) continue;
    const rows = sprintRaces[0].SprintResults.map(item => ({
      id: `spr_${raceId}_${item.position || "dnf"}_${item.Driver.driverId}`,
      raceId, driverId: item.Driver.driverId, constructorId: item.Constructor.constructorId,
      grid: Number(item.grid), position: item.position ? Number(item.position) : 999,
      positionText: item.positionText || "DNF", points: Number(item.points),
      time: item.Time?.time || "", status: item.status
    }));
    if (rows.length) { await upsert("sprint_results", rows); count += rows.length; }
  }
  console.log(`  Imported ${count} sprint results`);
}

async function importQualifying() {
  console.log(`\n--- Qualifying Results (${season}) ---`);
  const data = await fetchAll(`${API_BASE}/${season}/qualifying.json`);
  const races = data.MRData.RaceTable.Races;
  if (!races || races.length === 0) { console.log("  No qualifying found"); return; }
  let count = 0;
  for (const race of races) {
    const round = String(race.round).padStart(2, "0");
    const raceId = `${season}_${round}`;
    const qualyArray = race.QualifyingResults || [];
    const rows = qualyArray.map(item => ({
      id: `qual_${raceId}_${item.position}_${item.Driver.driverId}`,
      raceId, driverId: item.Driver.driverId, constructorId: item.Constructor.constructorId,
      position: Number(item.position), q1: item.Q1, q2: item.Q2, q3: item.Q3
    }));
    if (rows.length) { await upsert("qualifying", rows); count += rows.length; }
  }
  console.log(`  Imported ${count} qualifying rows across ${races.length} races`);
}

async function importPitstops() {
  console.log(`\n--- Pit Stops (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}.json`);
  const allRaces = data.MRData.RaceTable.Races;
  let count = 0;
  for (const race of allRaces) {
    const round = String(race.round).padStart(2, "0");
    const raceId = `${season}_${round}`;
    let pitData;
    try { pitData = await fetchJson(`${API_BASE}/${season}/${race.round}/pitstops.json`); } catch { continue; }
    const pitRaces = pitData.MRData.RaceTable?.Races;
    if (!pitRaces?.[0]?.PitStops) continue;
    const rows = pitRaces[0].PitStops.map(item => ({
      id: `pit_${raceId}_${item.driverId}_${item.stop}_${item.lap}`,
      raceId, driverId: item.driverId, lap: Number(item.lap),
      stop: Number(item.stop), time: item.time, duration: item.duration
    }));
    if (rows.length) { await upsert("pitstops", rows); count += rows.length; }
  }
  console.log(`  Imported ${count} pit stops`);
}

async function importDriverStandings() {
  console.log(`\n--- Driver Standings (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}/driverstandings.json`);
  const list = data.MRData.StandingsTable?.StandingsLists?.[0]?.DriverStandings;
  if (!list || list.length === 0) { console.log("  No standings found"); return; }
  const standings = list.map(s => ({
    driverId: s.Driver.driverId, points: Number(s.points),
    position: Number(s.position), wins: Number(s.wins)
  }));
  const { error } = await supabase.rpc("import_driver_standings", { standings });
  // Fallback: update drivers directly
  if (error) {
    for (const s of standings) {
      await supabase.from("drivers").update({ points: s.points, position: s.position, wins: s.wins }).eq("id", s.driverId);
    }
  }
  console.log(`  Imported ${standings.length} driver standings`);
}

async function importConstructorStandings() {
  console.log(`\n--- Constructor Standings (${season}) ---`);
  const data = await fetchJson(`${API_BASE}/${season}/constructorstandings.json`);
  const list = data.MRData.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings;
  if (!list || list.length === 0) { console.log("  No standings found"); return; }
  const standings = list.map(s => ({
    constructorId: s.Constructor.constructorId, points: Number(s.points),
    position: Number(s.position), wins: Number(s.wins)
  }));
  for (const s of standings) {
    await supabase.from("constructors").update({ points: s.points, position: s.position, wins: s.wins }).eq("id", s.constructorId);
  }
  console.log(`  Imported ${standings.length} constructor standings`);
}

const TYPES = {
  drivers: importDrivers, constructors: importConstructors,
  circuits: importCircuits, races: importRaces,
  results: importResults, sprint: importSprints,
  qualifying: importQualifying, pitstops: importPitstops,
  driverstandings: importDriverStandings, constructorstandings: importConstructorStandings,
};

async function main() {
  console.log(`Ergast Import Tool — Season ${season}\n`);
  if (typeFilter && TYPES[typeFilter]) {
    await TYPES[typeFilter]();
  } else {
    for (const [name, fn] of Object.entries(TYPES)) {
      try { await fn(); } catch (e) { console.error(`  FAILED: ${e.message}`); }
    }
  }
  console.log("\nDone.");
}

main().catch(console.error);
