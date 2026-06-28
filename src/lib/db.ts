import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Driver, Constructor, Circuit, Race, RaceResult, HeroBanner, SprintResult, PracticeResult, QualifyingResult, PitStop } from "../types";
import { withTeamColor } from "./teamColors";

export interface ImportedWeather {
  raceId: string;
  sessionKey: number;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  trackTemperature: number | null;
  rainfall: number | null;
  importedAt: string;
}

export interface ImportedRaceControl {
  raceId: string;
  sessionKey: number;
  category: string;
  flag: string;
  driverNumber: number | null;
  lapNumber: number | null;
  message: string;
  date: string;
  scope: string;
  importedAt: string;
}

export interface ImportedStint {
  raceId: string;
  sessionKey: number;
  stintNumber: number;
  driverNumber: number;
  lapStart: number;
  lapEnd: number;
  compound: string;
  tyreAgeAtStart: number;
  importedAt: string;
}

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || "";

let supabase: SupabaseClient | null = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    });
    console.log("Supabase Client initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
  }
}

export { supabase };

// Key names for localStorage fallback
const STORAGE_KEYS = {
  DRIVERS: "f1_db_drivers_v1",
  CONSTRUCTORS: "f1_db_constructors_v1",
  CIRCUITS: "f1_db_circuits_v1",
  RACES: "f1_db_races_v1",
  RESULTS: "f1_db_results_v1",
  SPRINT_RESULTS: "f1_db_sprint_results_v1",
  PRACTICE_RESULTS: "f1_db_practice_results_v1",
  QUALIFYING: "f1_db_qualifying_v1",
  HERO_BANNERS: "f1_db_hero_banners_v1",
  PITSTOPS: "f1_db_pitstops_v1",
  OPENF1_WEATHER: "f1_db_openf1_weather_v1",
  OPENF1_RACE_CONTROL: "f1_db_openf1_race_control_v1",
  OPENF1_STINTS: "f1_db_openf1_stints_v1"
};

// Local storage helpers
function getLocal<T>(key: string, initial: T[]): T[] {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(data);
  } catch {
    return initial;
  }
}

function saveLocal<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

const SUPABASE_PAGE_SIZE = 1000;

async function fetchAllSupabaseRows<T>(
  table: string,
  options: {
    order?: { column: string; ascending: boolean };
    filters?: Array<{ column: string; value: string | number | boolean }>;
  } = {}
): Promise<T[]> {
  if (!supabase) return [];

  const rows: T[] = [];
  let from = 0;

  while (true) {
    let query: any = supabase.from(table).select("*");

    for (const filter of options.filters || []) {
      query = query.eq(filter.column, filter.value);
    }

    if (options.order) {
      query = query.order(options.order.column, { ascending: options.order.ascending });
    }

    const { data, error } = await query.range(from, from + SUPABASE_PAGE_SIZE - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;

    rows.push(...(data as T[]));

    if (data.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }

  return rows;
}

// Unified export manager
export const db = {
  isSupabaseEnabled(): boolean {
    return !!supabase;
  },

  // RESET
  async resetDatabase(): Promise<void> {
    if (supabase) {
      // For Supabase, we would try to bulk upsert/insert or request admin to re-run.
      // To prevent crashes during missing permissions, we also update local stores.
      console.warn("Reset requested. Doing clear in Supabase is omitted for safety — re-seeding local store.");
    }
    localStorage.removeItem(STORAGE_KEYS.DRIVERS);
    localStorage.removeItem(STORAGE_KEYS.CONSTRUCTORS);
    localStorage.removeItem(STORAGE_KEYS.CIRCUITS);
    localStorage.removeItem(STORAGE_KEYS.RACES);
    localStorage.removeItem(STORAGE_KEYS.RESULTS);
    localStorage.removeItem(STORAGE_KEYS.SPRINT_RESULTS);
    localStorage.removeItem(STORAGE_KEYS.PRACTICE_RESULTS);
    localStorage.removeItem(STORAGE_KEYS.QUALIFYING);
    localStorage.removeItem(STORAGE_KEYS.HERO_BANNERS);
    localStorage.removeItem(STORAGE_KEYS.PITSTOPS);
  },

  // DRIVERS
  async getDrivers(): Promise<Driver[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<Driver>("drivers", { order: { column: "points", ascending: false } });
        if (data.length > 0) return data;
      } catch (err) {
        console.error("Supabase getDrivers exception, using local:", err);
      }
    }
    // Sort local drivers by points
    const list = getLocal<Driver>(STORAGE_KEYS.DRIVERS, [] as Driver[]);
    return list.sort((a, b) => b.points - a.points);
  },

  async getDriver(id: string): Promise<Driver | null> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from("drivers").select("*").eq("id", id).maybeSingle();
        if (!error && data) return data as Driver;
      } catch (err) {
        console.error("Supabase getDriver exception:", err);
      }
    }
    const list = getLocal<Driver>(STORAGE_KEYS.DRIVERS, [] as Driver[]);
    return list.find((d) => d.id === id) || null;
  },

  async saveDriver(driver: Driver): Promise<void> {
    if (supabase) {
      try {
        const payload = { ...driver, points: Math.round(driver.points || 0) };
        const { error } = await supabase.from("drivers").upsert(payload);
        if (!error) return;
        console.error("Supabase saveDriver error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase saveDriver exception:", err);
      }
    }
    const list = getLocal<Driver>(STORAGE_KEYS.DRIVERS, [] as Driver[]);
    const index = list.findIndex((d) => d.id === driver.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...driver };
    } else {
      list.push(driver);
    }
    saveLocal(STORAGE_KEYS.DRIVERS, list);
  },

  async deleteDriver(id: string): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("drivers").delete().eq("id", id);
        if (!error) return;
        console.error("Supabase deleteDriver error:", error);
      } catch (err) {
        console.error("Supabase deleteDriver exception:", err);
      }
    }
    let list = getLocal<Driver>(STORAGE_KEYS.DRIVERS, [] as Driver[]);
    list = list.filter((d) => d.id !== id);
    saveLocal(STORAGE_KEYS.DRIVERS, list);
  },

  // CONSTRUCTORS
  async getConstructors(): Promise<Constructor[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<Constructor>("constructors", { order: { column: "points", ascending: false } });
        if (data.length > 0) return data.map(withTeamColor);
      } catch (err) {
        console.error("Supabase getConstructors exception:", err);
      }
    }
    const list = getLocal<Constructor>(STORAGE_KEYS.CONSTRUCTORS, [] as Constructor[]);
    return list.sort((a, b) => b.points - a.points).map(withTeamColor);
  },

  async getConstructor(id: string): Promise<Constructor | null> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from("constructors").select("*").eq("id", id).maybeSingle();
        if (!error && data) return withTeamColor(data as Constructor);
      } catch (err) {
        console.error("Supabase getConstructor exception:", err);
      }
    }
    const list = getLocal<Constructor>(STORAGE_KEYS.CONSTRUCTORS, [] as Constructor[]);
    const team = list.find((c) => c.id === id);
    return team ? withTeamColor(team) : null;
  },

  async saveConstructor(team: Constructor): Promise<void> {
    if (supabase) {
      try {
        const payload = { ...team, points: Math.round(team.points || 0) };
        const { error } = await supabase.from("constructors").upsert(payload);
        if (!error) return;
        console.error("Supabase saveConstructor error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase saveConstructor exception:", err);
      }
    }
    const list = getLocal<Constructor>(STORAGE_KEYS.CONSTRUCTORS, [] as Constructor[]);
    const index = list.findIndex((c) => c.id === team.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...team };
    } else {
      list.push(team);
    }
    saveLocal(STORAGE_KEYS.CONSTRUCTORS, list);
  },

  async deleteConstructor(id: string): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("constructors").delete().eq("id", id);
        if (!error) return;
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<Constructor>(STORAGE_KEYS.CONSTRUCTORS, [] as Constructor[]);
    list = list.filter((c) => c.id !== id);
    saveLocal(STORAGE_KEYS.CONSTRUCTORS, list);
  },

  // CIRCUITS
  async getCircuits(): Promise<Circuit[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<Circuit>("circuits");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<Circuit>(STORAGE_KEYS.CIRCUITS, [] as Circuit[]);
  },

  async getCircuit(id: string): Promise<Circuit | null> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from("circuits").select("*").eq("id", id).maybeSingle();
        if (!error && data) return data as Circuit;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<Circuit>(STORAGE_KEYS.CIRCUITS, [] as Circuit[]);
    return list.find((c) => c.id === id) || null;
  },

  async saveCircuit(circuit: Circuit): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("circuits").upsert(circuit);
        if (!error) return;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<Circuit>(STORAGE_KEYS.CIRCUITS, [] as Circuit[]);
    const index = list.findIndex((c) => c.id === circuit.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...circuit };
    } else {
      list.push(circuit);
    }
    saveLocal(STORAGE_KEYS.CIRCUITS, list);
  },

  async deleteCircuit(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("circuits").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<Circuit>(STORAGE_KEYS.CIRCUITS, [] as Circuit[]);
    list = list.filter((c) => c.id !== id);
    saveLocal(STORAGE_KEYS.CIRCUITS, list);
  },

  // RACES
  async getRaces(): Promise<Race[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<Race>("races", { order: { column: "round", ascending: true } });
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<Race>(STORAGE_KEYS.RACES, [] as Race[]);
    return list.sort((a, b) => a.round - b.round);
  },

  async getRace(id: string): Promise<Race | null> {
    if (supabase) {
      try {
        const { data, error } = await supabase.from("races").select("*").eq("id", id).maybeSingle();
        if (!error && data) return data as Race;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<Race>(STORAGE_KEYS.RACES, [] as Race[]);
    return list.find((r) => r.id === id) || null;
  },

  async saveRace(race: Race): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("races").upsert(race);
        if (!error) return;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<Race>(STORAGE_KEYS.RACES, [] as Race[]);
    const index = list.findIndex((r) => r.id === race.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...race };
    } else {
      list.push(race);
    }
    saveLocal(STORAGE_KEYS.RACES, list);
  },

  async deleteRace(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("races").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<Race>(STORAGE_KEYS.RACES, [] as Race[]);
    list = list.filter((r) => r.id !== id);
    saveLocal(STORAGE_KEYS.RACES, list);
  },

  // RESULTS
  async getResults(): Promise<RaceResult[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<RaceResult>("results");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<RaceResult>(STORAGE_KEYS.RESULTS, [] as RaceResult[]);
  },

  async getRaceResults(raceId: string): Promise<RaceResult[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<RaceResult>("results", {
          filters: [{ column: "raceId", value: raceId }],
          order: { column: "position", ascending: true }
        });
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<RaceResult>(STORAGE_KEYS.RESULTS, [] as RaceResult[]);
    return list
      .filter((r) => r.raceId === raceId)
      .sort((a, b) => a.position - b.position);
  },

  async getDriverResults(driverId: string): Promise<RaceResult[]> {
    const list = await this.getResults();
    return list.filter((r) => r.driverId === driverId);
  },

  async getConstructorResults(constructorId: string): Promise<RaceResult[]> {
    const list = await this.getResults();
    return list.filter((r) => r.constructorId === constructorId);
  },

  async saveResult(result: RaceResult): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("results").upsert(result);
        if (!error) return;
        console.error("Supabase saveResult error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase saveResult exception:", err);
      }
    }
    const list = getLocal<RaceResult>(STORAGE_KEYS.RESULTS, [] as RaceResult[]);
    const index = list.findIndex((r) => r.id === result.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...result };
    } else {
      list.push(result);
    }
    saveLocal(STORAGE_KEYS.RESULTS, list);
  },

  async deleteResult(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("results").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<RaceResult>(STORAGE_KEYS.RESULTS, [] as RaceResult[]);
    list = list.filter((r) => r.id !== id);
    saveLocal(STORAGE_KEYS.RESULTS, list);
  },

  // SPRINT RESULTS
  async getSprintResults(): Promise<SprintResult[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<SprintResult>("sprint_results");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<SprintResult>(STORAGE_KEYS.SPRINT_RESULTS, [] as SprintResult[]);
  },

  async getRaceSprintResults(raceId: string): Promise<SprintResult[]> {
    const list = await this.getSprintResults();
    return list.filter((r) => r.raceId === raceId);
  },

  async saveSprintResult(result: SprintResult): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("sprint_results").upsert(result);
        if (!error) return;
        console.error("Supabase saveSprintResult error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase saveSprintResult exception:", err);
      }
    }
    const list = getLocal<SprintResult>(STORAGE_KEYS.SPRINT_RESULTS, [] as SprintResult[]);
    const index = list.findIndex((r) => r.id === result.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...result };
    } else {
      list.push(result);
    }
    saveLocal(STORAGE_KEYS.SPRINT_RESULTS, list);
  },

  async deleteSprintResult(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("sprint_results").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<SprintResult>(STORAGE_KEYS.SPRINT_RESULTS, [] as SprintResult[]);
    list = list.filter((r) => r.id !== id);
    saveLocal(STORAGE_KEYS.SPRINT_RESULTS, list);
  },

  // PRACTICE RESULTS
  async getPracticeResults(): Promise<PracticeResult[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<PracticeResult>("practice_results");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<PracticeResult>(STORAGE_KEYS.PRACTICE_RESULTS, [] as PracticeResult[]);
  },

  async getRacePracticeResults(raceId: string, session: "FP1" | "FP2" | "FP3"): Promise<PracticeResult[]> {
    const list = await this.getPracticeResults();
    return list.filter((r) => r.raceId === raceId && r.session === session).sort((a, b) => a.position - b.position);
  },

  async savePracticeResult(result: PracticeResult): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("practice_results").upsert(result);
        if (!error) return;
        console.error("Supabase savePracticeResult error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase savePracticeResult exception:", err);
      }
    }
    const list = getLocal<PracticeResult>(STORAGE_KEYS.PRACTICE_RESULTS, [] as PracticeResult[]);
    const index = list.findIndex((r) => r.id === result.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...result };
    } else {
      list.push(result);
    }
    saveLocal(STORAGE_KEYS.PRACTICE_RESULTS, list);
  },

  async deletePracticeResult(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("practice_results").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<PracticeResult>(STORAGE_KEYS.PRACTICE_RESULTS, [] as PracticeResult[]);
    list = list.filter((r) => r.id !== id);
    saveLocal(STORAGE_KEYS.PRACTICE_RESULTS, list);
  },

  // QUALIFYING
  async getQualifyingResults(): Promise<QualifyingResult[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<QualifyingResult>("qualifying");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<QualifyingResult>(STORAGE_KEYS.QUALIFYING, [] as QualifyingResult[]);
  },

  async getRaceQualifying(raceId: string): Promise<QualifyingResult[]> {
    const list = await this.getQualifyingResults();
    return list.filter((q) => q.raceId === raceId);
  },

  async saveQualifyingResult(result: QualifyingResult): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("qualifying").upsert(result);
        if (!error) return;
        console.error("Supabase saveQualifyingResult error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase saveQualifyingResult exception:", err);
      }
    }
    const list = getLocal<QualifyingResult>(STORAGE_KEYS.QUALIFYING, [] as QualifyingResult[]);
    const index = list.findIndex((r) => r.id === result.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...result };
    } else {
      list.push(result);
    }
    saveLocal(STORAGE_KEYS.QUALIFYING, list);
  },

  async deleteQualifyingResult(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("qualifying").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<QualifyingResult>(STORAGE_KEYS.QUALIFYING, [] as QualifyingResult[]);
    list = list.filter((r) => r.id !== id);
    saveLocal(STORAGE_KEYS.QUALIFYING, list);
  },

  // PITSTOPS
  async getPitStops(): Promise<PitStop[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<PitStop>("pitstops");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<PitStop>(STORAGE_KEYS.PITSTOPS, [] as PitStop[]);
  },

  async getRacePitStops(raceId: string): Promise<PitStop[]> {
    const list = await this.getPitStops();
    return list.filter((p) => p.raceId === raceId).sort((a, b) => a.lap - b.lap || a.stop - b.stop);
  },

  async savePitStop(pitstop: PitStop): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("pitstops").upsert(pitstop);
        if (!error) return;
        console.error("Supabase savePitStop error, writing to local too:", error);
      } catch (err) {
        console.error("Supabase savePitStop exception:", err);
      }
    }
    const list = getLocal<PitStop>(STORAGE_KEYS.PITSTOPS, [] as PitStop[]);
    const index = list.findIndex((p) => p.id === pitstop.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...pitstop };
    } else {
      list.push(pitstop);
    }
    saveLocal(STORAGE_KEYS.PITSTOPS, list);
  },

  async deletePitStop(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("pitstops").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<PitStop>(STORAGE_KEYS.PITSTOPS, [] as PitStop[]);
    list = list.filter((p) => p.id !== id);
    saveLocal(STORAGE_KEYS.PITSTOPS, list);
  },

  // STANDINGS — recalculate driver and constructor points, podiums, poles from race + sprint + qualifying results
  async calculateStandings(): Promise<void> {
    const results = await this.getResults();
    const sprints = await this.getSprintResults();
    const allResults = [...results, ...sprints];

    // Driver aggregates
    const driverPoints: Record<string, number> = {};
    const driverWins: Record<string, number> = {};
    const driverPodiums: Record<string, number> = {};
    const driverPoles: Record<string, number> = {};

    for (const r of allResults) {
      driverPoints[r.driverId] = (driverPoints[r.driverId] || 0) + r.points;
    }

    // Wins, podiums, poles from race results only
    for (const r of results) {
      if (r.position === 1) driverWins[r.driverId] = (driverWins[r.driverId] || 0) + 1;
      if (r.position >= 1 && r.position <= 3) driverPodiums[r.driverId] = (driverPodiums[r.driverId] || 0) + 1;
      if (Number(r.grid) === 1) driverPoles[r.driverId] = (driverPoles[r.driverId] || 0) + 1;
    }

    const drivers = await this.getDrivers();
    for (const driver of drivers) {
      let changed = false;
      const pts = driverPoints[driver.id] || 0;
      const roundedPts = Math.round(pts);
      if (driver.points !== roundedPts) { driver.points = roundedPts; changed = true; }
      const w = driverWins[driver.id] || 0;
      if (driver.wins !== w) { driver.wins = w; changed = true; }
      const p = driverPodiums[driver.id] || 0;
      if (driver.podiums !== p) { driver.podiums = p; changed = true; }
      const po = driverPoles[driver.id] || 0;
      if (driver.poles !== po) { driver.poles = po; changed = true; }
      if (changed) await this.saveDriver(driver);
    }

    // Constructor aggregates
    const constructorPoints: Record<string, number> = {};
    const constructorWins: Record<string, number> = {};
    const constructorPoles: Record<string, number> = {};

    for (const r of allResults) {
      constructorPoints[r.constructorId] = (constructorPoints[r.constructorId] || 0) + r.points;
    }

    for (const r of results) {
      if (r.position === 1) constructorWins[r.constructorId] = (constructorWins[r.constructorId] || 0) + 1;
      if (Number(r.grid) === 1) constructorPoles[r.constructorId] = (constructorPoles[r.constructorId] || 0) + 1;
    }

    const constructors = await this.getConstructors();
    for (const c of constructors) {
      let changed = false;
      const pts = constructorPoints[c.id] || 0;
      const roundedPts = Math.round(pts);
      if (c.points !== roundedPts) { c.points = roundedPts; changed = true; }
      const w = constructorWins[c.id] || 0;
      if (c.wins !== w) { c.wins = w; changed = true; }
      const po = constructorPoles[c.id] || 0;
      if ((c.poles || 0) !== po) { c.poles = po; changed = true; }
      if (changed) await this.saveConstructor(c);
    }

    await this.calculateChampionships();
  },

  // CHAMPIONSHIPS — auto-calculate constructor and driver championships from year-by-year standings
  async calculateChampionships(): Promise<void> {
    const results = await this.getResults();
    const sprints = await this.getSprintResults();
    const races = await this.getRaces();
    const allYearResults = [...results, ...sprints];

    const raceSeason: Map<string, number> = new Map(races.map((r) => [r.id, r.season]));
    const seasons: Record<number, Record<string, number>> = {};

    for (const r of allYearResults) {
      const season = raceSeason.get(r.raceId);
      if (season == null) continue;
      if (!seasons[season]) seasons[season] = {};
      seasons[season][r.constructorId] = (seasons[season][r.constructorId] || 0) + r.points;
    }


    const driverSeasons: Record<number, Record<string, number>> = {};
    for (const r of allYearResults) {
      const season = raceSeason.get(r.raceId);
      if (season == null) continue;
      if (!driverSeasons[season]) driverSeasons[season] = {};
      driverSeasons[season][r.driverId] = (driverSeasons[season][r.driverId] || 0) + r.points;
    }

    const constructorTitles: Record<string, number> = {};
    const driverTitles: Record<string, number> = {};

    // Constructor champions per season
    for (const season of Object.keys(seasons).map(Number)) {
      const entries = Object.entries(seasons[season]);
      if (entries.length === 0) continue;
      entries.sort(([, a], [, b]) => b - a);
      const winner = entries[0][0];
      if (winner) constructorTitles[winner] = (constructorTitles[winner] || 0) + 1;
    }

    // Driver champions per season
    for (const season of Object.keys(driverSeasons).map(Number)) {
      const entries = Object.entries(driverSeasons[season]);
      if (entries.length === 0) continue;
      entries.sort(([, a], [, b]) => b - a);
      const winner = entries[0][0];
      if (winner) driverTitles[winner] = (driverTitles[winner] || 0) + 1;
    }

    const constructors = await this.getConstructors();
    for (const c of constructors) {
      const titles = constructorTitles[c.id] || 0;
      if (c.championships !== titles) {
        c.championships = titles;
        await this.saveConstructor(c);
      }
    }

    const drivers = await this.getDrivers();
    for (const d of drivers) {
      const titles = driverTitles[d.id] || 0;
      if (d.championships !== titles) {
        d.championships = titles;
        await this.saveDriver(d);
      }
    }
  },

  // STANDINGS — import driver standings from API (updates points + position + wins)
  async importDriverStandings(standings: { driverId: string; points: number; position: number; wins: number }[]): Promise<void> {
    for (const s of standings) {
      const driver = await this.getDriver(s.driverId);
      if (driver) {
        driver.points = s.points;
        driver.position = s.position;
        driver.wins = s.wins;
        await this.saveDriver(driver);
      }
    }
  },

  async importConstructorStandings(standings: { constructorId: string; points: number; position: number; wins: number }[]): Promise<void> {
    for (const s of standings) {
      const c = await this.getConstructor(s.constructorId);
      if (c) {
        c.points = s.points;
        c.position = s.position;
        c.wins = s.wins;
        await this.saveConstructor(c);
      }
    }
  },

  // HERO BANNERS
  async getHeroBanners(): Promise<HeroBanner[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<HeroBanner>("hero_banners");
        if (data.length > 0) return data;
      } catch (err) {
        console.error(err);
      }
    }
    return getLocal<HeroBanner>(STORAGE_KEYS.HERO_BANNERS, [] as HeroBanner[]);
  },

  async saveHeroBanner(banner: HeroBanner): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("hero_banners").upsert(banner);
        if (!error) return;
      } catch (err) {
        console.error(err);
      }
    }
    const list = getLocal<HeroBanner>(STORAGE_KEYS.HERO_BANNERS, [] as HeroBanner[]);
    const index = list.findIndex((b) => b.id === banner.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...banner };
    } else {
      list.push(banner);
    }
    saveLocal(STORAGE_KEYS.HERO_BANNERS, list);
  },

  async deleteHeroBanner(id: string): Promise<void> {
    if (supabase) {
      try {
        await supabase.from("hero_banners").delete().eq("id", id);
      } catch (err) {
        console.error(err);
      }
    }
    let list = getLocal<HeroBanner>(STORAGE_KEYS.HERO_BANNERS, [] as HeroBanner[]);
    list = list.filter((b) => b.id !== id);
    saveLocal(STORAGE_KEYS.HERO_BANNERS, list);
  },

  // ── OpenF1 Import ──

  async getOpenF1Weather(raceId: string): Promise<ImportedWeather[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<ImportedWeather>("openf1_weather");
        if (data.length > 0) return data.filter((w) => w.raceId === raceId);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedWeather>(STORAGE_KEYS.OPENF1_WEATHER, []);
    return all.filter((w) => w.raceId === raceId);
  },

  async saveOpenF1Weather(items: ImportedWeather[]): Promise<void> {
    if (supabase) {
      try {
        for (const item of items) {
          const { error } = await supabase.from("openf1_weather").upsert(item);
          if (error) console.error("Supabase saveOpenF1Weather error:", error);
        }
        return;
      } catch (err) {
        console.error(err);
      }
    }
    const existing = getLocal<ImportedWeather>(STORAGE_KEYS.OPENF1_WEATHER, []);
    const filtered = existing.filter((w) => !items.some((i) => i.raceId === w.raceId && i.sessionKey === w.sessionKey));
    saveLocal(STORAGE_KEYS.OPENF1_WEATHER, [...filtered, ...items]);
  },

  async getOpenF1RaceControl(raceId: string): Promise<ImportedRaceControl[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<ImportedRaceControl>("openf1_race_control");
        if (data.length > 0) return data.filter((rc) => rc.raceId === raceId);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedRaceControl>(STORAGE_KEYS.OPENF1_RACE_CONTROL, []);
    return all.filter((rc) => rc.raceId === raceId);
  },

  async saveOpenF1RaceControl(items: ImportedRaceControl[]): Promise<void> {
    if (supabase) {
      try {
        for (const item of items) {
          const payload = {
            ...item,
            flag: item.flag ?? ""
          };
          const { error } = await supabase.from("openf1_race_control").upsert(payload);
          if (error) console.error("Supabase saveOpenF1RaceControl error:", error);
        }
        return;
      } catch (err) {
        console.error(err);
      }
    }
    const existing = getLocal<ImportedRaceControl>(STORAGE_KEYS.OPENF1_RACE_CONTROL, []);
    const filtered = existing.filter((rc) => !items.some((i) => i.raceId === rc.raceId && i.sessionKey === rc.sessionKey));
    saveLocal(STORAGE_KEYS.OPENF1_RACE_CONTROL, [...filtered, ...items]);
  },

  async getOpenF1Stints(raceId: string): Promise<ImportedStint[]> {
    if (supabase) {
      try {
        const data = await fetchAllSupabaseRows<ImportedStint>("openf1_stints");
        if (data.length > 0) return data.filter((s) => s.raceId === raceId);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedStint>(STORAGE_KEYS.OPENF1_STINTS, []);
    return all.filter((s) => s.raceId === raceId);
  },

  async saveOpenF1Stints(items: ImportedStint[]): Promise<void> {
    if (supabase) {
      try {
        for (const item of items) {
          const { error } = await supabase.from("openf1_stints").upsert(item);
          if (error) console.error("Supabase saveOpenF1Stints error:", error);
        }
        return;
      } catch (err) {
        console.error(err);
      }
    }
    const existing = getLocal<ImportedStint>(STORAGE_KEYS.OPENF1_STINTS, []);
    const filtered = existing.filter((s) => !items.some((i) => i.raceId === s.raceId && i.sessionKey === s.sessionKey && i.driverNumber === s.driverNumber && i.stintNumber === s.stintNumber));
    saveLocal(STORAGE_KEYS.OPENF1_STINTS, [...filtered, ...items]);
  },

  async deleteOpenF1Weather(raceId: string): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("openf1_weather").delete().eq("raceId", raceId);
        if (error) console.error("Supabase deleteOpenF1Weather error:", error);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedWeather>(STORAGE_KEYS.OPENF1_WEATHER, []);
    saveLocal(STORAGE_KEYS.OPENF1_WEATHER, all.filter((w) => w.raceId !== raceId));
  },

  async deleteOpenF1RaceControl(raceId: string): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("openf1_race_control").delete().eq("raceId", raceId);
        if (error) console.error("Supabase deleteOpenF1RaceControl error:", error);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedRaceControl>(STORAGE_KEYS.OPENF1_RACE_CONTROL, []);
    saveLocal(STORAGE_KEYS.OPENF1_RACE_CONTROL, all.filter((rc) => rc.raceId !== raceId));
  },

  async deleteOpenF1Stints(raceId: string): Promise<void> {
    if (supabase) {
      try {
        const { error } = await supabase.from("openf1_stints").delete().eq("raceId", raceId);
        if (error) console.error("Supabase deleteOpenF1Stints error:", error);
      } catch (err) {
        console.error(err);
      }
    }
    const all = getLocal<ImportedStint>(STORAGE_KEYS.OPENF1_STINTS, []);
    saveLocal(STORAGE_KEYS.OPENF1_STINTS, all.filter((s) => s.raceId !== raceId));
  },
};
