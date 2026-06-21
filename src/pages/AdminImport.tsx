import { useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult, QualifyingResult, PitStop, OpenF1Session, OpenF1Stint, OpenF1Weather, OpenF1Lap, OpenF1TeamRadio } from "../types";
import { ArrowLeft, Layers, Database, Globe, CheckCircle, Code, Shield, Trophy, BarChart3, Zap, Flag, Wrench, CloudSun } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();
const SEASON_YEARS = Array.from({ length: CURRENT_YEAR - 1950 + 2 }, (_, i) => 1950 + i).reverse();

const API_BASE = "https://api.jolpi.ca/ergast/f1";
const OPENF1_BASE = "https://api.openf1.org/v1";

const DEFAULT_CIRCUIT_LENGTH_KM = 5.4;
const DEFAULT_CIRCUIT_TURNS = 15;

const TEAM_COLORS: Record<string, string> = {
  ferrari: "#E8002D",
  mclaren: "#FF8000",
  mercedes: "#00D2BE",
  red_bull: "#3671C6",
  aston_martin: "#229971",
  williams: "#1868DB",
  alpine: "#0090FF",
  haas: "#B6BABD",
  rb: "#FFFFFF",
  racing_bulls: "#FFFFFF",
  audi: "#BB0A30",
  sauber: "#BB0A30",
  cadillac: "#003DA5"
};

const CIRCUIT_SPECS: Record<string, { lengthKm: number; turns: number }> = {
  albert_park: { lengthKm: 5.278, turns: 14 },
  americas: { lengthKm: 5.513, turns: 20 },
  bahrain: { lengthKm: 5.412, turns: 15 },
  baku: { lengthKm: 6.003, turns: 20 },
  catalunya: { lengthKm: 4.657, turns: 14 },
  hungaroring: { lengthKm: 4.381, turns: 14 },
  imola: { lengthKm: 4.909, turns: 19 },
  interlagos: { lengthKm: 4.309, turns: 15 },
  jeddah: { lengthKm: 6.174, turns: 27 },
  losail: { lengthKm: 5.419, turns: 16 },
  marina_bay: { lengthKm: 4.94, turns: 19 },
  miami: { lengthKm: 5.412, turns: 19 },
  monaco: { lengthKm: 3.337, turns: 19 },
  monza: { lengthKm: 5.793, turns: 11 },
  red_bull_ring: { lengthKm: 4.318, turns: 10 },
  rodriguez: { lengthKm: 4.304, turns: 17 },
  shanghai: { lengthKm: 5.451, turns: 16 },
  silverstone: { lengthKm: 5.891, turns: 18 },
  spa: { lengthKm: 7.004, turns: 19 },
  suzuka: { lengthKm: 5.807, turns: 18 },
  vegas: { lengthKm: 6.201, turns: 17 },
  villeneuve: { lengthKm: 4.361, turns: 14 },
  yas_marina: { lengthKm: 5.281, turns: 16 },
  zandvoort: { lengthKm: 4.259, turns: 14 },
  hockenheimring: { lengthKm: 4.574, turns: 17 },
  indianapolis: { lengthKm: 4.192, turns: 13 },
  istanbul: { lengthKm: 5.338, turns: 14 },
  magny_cours: { lengthKm: 4.411, turns: 17 },
  mugello: { lengthKm: 5.245, turns: 15 },
  nurburgring: { lengthKm: 5.148, turns: 15 },
  portimao: { lengthKm: 4.653, turns: 15 },
  sepang: { lengthKm: 5.543, turns: 15 },
  sochi: { lengthKm: 5.848, turns: 18 },
  valencia: { lengthKm: 5.419, turns: 25 },
  yeongam: { lengthKm: 5.615, turns: 18 }
};

function getTeamColor(constructorId: string, name: string): string {
  const normalizedName = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return TEAM_COLORS[constructorId] || TEAM_COLORS[normalizedName] || "#FFFFFF";
}

async function fetchPaginated(baseUrl: string, appendLog: (msg: string) => void): Promise<any> {
  let offset = 0;
  let combinedData: any = null;

  while (true) {
    const url = `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}limit=1000&offset=${offset}`;
    appendLog(`  Fetching offset=${offset}...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const data = await res.json();

    if (!combinedData) {
      combinedData = data;
    } else {
      const existingRaces = combinedData.MRData.RaceTable.Races;
      const newRaces = data.MRData.RaceTable.Races;
      for (const race of newRaces) {
        const existing = existingRaces.find((r: any) => r.round === race.round);
        if (existing) {
          for (const key of ["Results", "SprintResults", "QualifyingResults"]) {
            if (race[key]) existing[key] = [...(existing[key] || []), ...race[key]];
          }
        } else {
          existingRaces.push(race);
        }
      }
    }

    const total = Number(data.MRData.total);
    const returnedOffset = Number(data.MRData.offset);
    const pageSize = data.MRData.RaceTable.Races.reduce((count: number, race: any) => {
      return count
        + (race.Results?.length || 0)
        + (race.SprintResults?.length || 0)
        + (race.QualifyingResults?.length || 0);
    }, 0);

    offset = returnedOffset + pageSize;
    if (offset >= total || pageSize === 0) break;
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

  const executeApiImport = async (type: "drivers" | "constructors" | "circuits" | "races" | "results" | "driverstandings" | "constructorstandings" | "sprint" | "qualifying" | "pitstops" | "openf1") => {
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
          const existingDriver = await db.getDriver(item.driverId);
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
            biography: existingDriver?.biography || `${givenName} ${familyName} is a professional motorsport driver.`,
            imageUrl: existingDriver?.imageUrl || "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=400&q=80",
            bannerUrl: existingDriver?.bannerUrl || "",
            numberLogoUrl: existingDriver?.numberLogoUrl || "",
            featured: existingDriver?.featured || false,
            wins: existingDriver?.wins || 0,
            podiums: existingDriver?.podiums || 0,
            poles: existingDriver?.poles || 0,
            championships: existingDriver?.championships || 0,
            points: existingDriver?.points || 0,
            position: existingDriver?.position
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

        for (const item of constructorTable) {
          const fallback = (v: string | undefined, def: string) => v && v.trim() ? v : def;
          const existingConstructor = await db.getConstructor(item.constructorId);
          const name = fallback(item.name, "Unknown Constructor");
          const mapped: Constructor = {
            id: item.constructorId || `team_${Date.now()}`,
            name,
            nationality: fallback(item.nationality, "Unknown"),
            biography: existingConstructor?.biography || `${name} is an elite Grand Prix constructor.`,
            imageUrl: existingConstructor?.imageUrl || "https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=400&q=80",
            logoUrl: existingConstructor?.logoUrl || "",
            colorCode: getTeamColor(item.constructorId, name),
            featured: existingConstructor?.featured || false,
            wins: existingConstructor?.wins || 0,
            poles: existingConstructor?.poles || 0,
            championships: existingConstructor?.championships || 0,
            points: existingConstructor?.points || 0,
            position: existingConstructor?.position
          };
          await db.saveConstructor(mapped);
          appendLog(`Ingested Constructor: ${mapped.name} [${mapped.colorCode}]`);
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
          const existingCircuit = await db.getCircuit(item.circuitId);
          const importedSpec = CIRCUIT_SPECS[item.circuitId] || {
            lengthKm: DEFAULT_CIRCUIT_LENGTH_KM,
            turns: DEFAULT_CIRCUIT_TURNS
          };
          const hasCustomLength = existingCircuit && existingCircuit.lengthKm !== DEFAULT_CIRCUIT_LENGTH_KM;
          const hasCustomTurns = existingCircuit && existingCircuit.turns !== DEFAULT_CIRCUIT_TURNS;
          const mapped: Circuit = {
            id: item.circuitId,
            name: item.circuitName,
            locality: item.Location.locality,
            country: item.Location.country,
            lengthKm: hasCustomLength ? existingCircuit.lengthKm : importedSpec.lengthKm,
            turns: hasCustomTurns ? existingCircuit.turns : importedSpec.turns,
            lapRecordTime: existingCircuit?.lapRecordTime || "1:31.000",
            lapRecordHolder: existingCircuit?.lapRecordHolder || "Lap Record",
            lapRecordYear: existingCircuit?.lapRecordYear || `${targetSeason}`,
            imageUrl: existingCircuit?.imageUrl || "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80",
            biography: existingCircuit?.biography || `${item.circuitName} is a motorsport track located in ${item.Location.locality}, ${item.Location.country}. Hosts the Grand Prix events of Formula 1.`,
            featured: existingCircuit?.featured || false
          };
          await db.saveCircuit(mapped);
          appendLog(`Ingested Circuit: ${mapped.name} [${mapped.country}] - ${mapped.lengthKm} km, ${mapped.turns} turns`);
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

        appendLog("Auto-calculating standings from imported results...");
        await db.calculateStandings();
        appendLog("Standings, podiums, and poles updated.");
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
          if (!sprintRes.ok) continue;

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

        if (totalSprints > 0) {
          appendLog("Auto-calculating standings from sprint results...");
          await db.calculateStandings();
          appendLog("Standings, podiums, and poles updated.");
        }
      }

      else if (type === "qualifying") {
        const baseUrl = `${API_BASE}/${targetSeason}/qualifying.json`;
        appendLog(`Fetching all qualifying results from "${baseUrl}" (paginated)...`);
        const data = await fetchPaginated(baseUrl, appendLog);

        const races = data.MRData.RaceTable.Races;
        if (!races || races.length === 0) {
          throw new Error("No qualifying results found for this season.");
        }

        appendLog(`Received qualifying for ${races.length} race(s).`);

        let totalQualifying = 0;
        for (const race of races) {
          const round = String(race.round).padStart(2, "0");
          const raceId = `${targetSeason}_${round}`;
          const qualyArray = race.QualifyingResults || [];

          for (const item of qualyArray) {
            const mapped: QualifyingResult = {
              id: `qual_${raceId}_${item.position}_${item.Driver.driverId}`,
              raceId,
              driverId: item.Driver.driverId,
              constructorId: item.Constructor.constructorId,
              position: Number(item.position),
              q1: item.Q1,
              q2: item.Q2,
              q3: item.Q3
            };
            await db.saveQualifyingResult(mapped);
            totalQualifying++;
          }

          appendLog(`  Round ${round}: ${qualyArray.length} qualifying entries for "${race.raceName}"`);
        }

        appendLog(`Ingested ${totalQualifying} total qualifying rows across ${races.length} races.`);

        if (totalQualifying > 0) {
          appendLog("Auto-calculating pole positions from qualifying data...");
          await db.calculateStandings();
          appendLog("Pole positions updated.");
        }
      }

      else if (type === "pitstops") {
        const racesUrl = `${API_BASE}/${targetSeason}.json`;
        appendLog(`Fetching race calendar from "${racesUrl}"...`);
        const racesRes = await fetch(racesUrl);
        if (!racesRes.ok) throw new Error("Failed to fetch race calendar for pitstop import");
        const racesData = await racesRes.json();
        const allRaces = racesData.MRData.RaceTable.Races;

        appendLog(`Checking ${allRaces.length} rounds for pitstop data...`);

        let totalPitstops = 0;
        for (const race of allRaces) {
          const round = String(race.round).padStart(2, "0");
          const raceId = `${targetSeason}_${round}`;

          const pitUrl = `${API_BASE}/${targetSeason}/${race.round}/pitstops.json`;
          const pitRes = await fetch(pitUrl);
          if (!pitRes.ok) continue;

          const pitData = await pitRes.json();
          const pitRaces = pitData.MRData.RaceTable?.Races;
          if (!pitRaces?.[0]?.PitStops) continue;

          const pitStops = pitRaces[0].PitStops;
          for (const item of pitStops) {
            const mapped: PitStop = {
              id: `pit_${raceId}_${item.driverId}_${item.stop}_${item.lap}`,
              raceId,
              driverId: item.driverId,
              lap: Number(item.lap),
              stop: Number(item.stop),
              time: item.time,
              duration: item.duration
            };
            await db.savePitStop(mapped);
            totalPitstops++;
          }

          appendLog(`  Round ${round}: ${pitStops.length} pitstops for "${race.raceName}"`);
        }

        if (totalPitstops === 0) {
          appendLog(`No pitstop data found for season ${targetSeason}.`);
        } else {
          appendLog(`Ingested ${totalPitstops} total pitstop records.`);
        }
      }

      else if (type === "openf1") {
        appendLog(`Starting OpenF1 data import for season ${targetSeason}...`);

        const allDriversList = await db.getDrivers();
        const numberToDriverId: Record<string, string> = {};
        for (const d of allDriversList) {
          if (d.permanentNumber) numberToDriverId[d.permanentNumber] = d.id;
        }

        const allRacesList = await db.getRaces();
        const seasonRaces = allRacesList.filter(r => r.season === targetSeason);

        const meetingsRes = await fetch(`${OPENF1_BASE}/meetings?year=${targetSeason}`);
        const meetings = await meetingsRes.json();
        appendLog(`Found ${meetings.length} meetings for ${targetSeason}`);

        let totalSessions = 0;
        let totalStints = 0;
        let totalWeather = 0;
        let totalLaps = 0;
        let totalRadio = 0;

        for (const meeting of meetings) {
          const locationLower = (meeting.meeting_name || meeting.country_name || "").toLowerCase();
          const matchedRace = seasonRaces.find(r => {
            const raceLower = r.name.toLowerCase();
            return raceLower.includes(locationLower) || locationLower.includes(raceLower);
          });

          if (!matchedRace) {
            appendLog(`  No race match for meeting: ${meeting.meeting_name} (${meeting.country_name}), skipping...`);
            continue;
          }

          const raceId = matchedRace.id;

          const sessionsRes = await fetch(`${OPENF1_BASE}/sessions?meeting_key=${meeting.meeting_key}`);
          const sessions = await sessionsRes.json();

          for (const sess of sessions) {
            const sessionKey = sess.session_key;

            const openF1Session: OpenF1Session = {
              session_key: sessionKey,
              meeting_key: meeting.meeting_key,
              race_id: raceId,
              session_name: sess.session_name || sess.session_type || "Unknown",
              session_type: sess.session_type || "",
              date_start: sess.date_start,
              date_end: sess.date_end,
              gmt_offset: sess.gmt_offset || "",
              location: sess.location || ""
            };
            await db.saveOpenF1Session(openF1Session);
            totalSessions++;

            const stintsRes = await fetch(`${OPENF1_BASE}/stints?session_key=${sessionKey}`);
            const stints = await stintsRes.json();
            for (const s of stints) {
              const stint: OpenF1Stint = {
                id: `stint_${sessionKey}_${s.driver_number}_${s.stint_number}`,
                session_key: sessionKey,
                driver_number: s.driver_number,
                driver_id: numberToDriverId[String(s.driver_number)] || undefined,
                stint_number: s.stint_number,
                lap_start: s.lap_start,
                lap_end: s.lap_end,
                compound: s.compound || "",
                tire_age: s.tyre_age || 0
              };
              await db.saveOpenF1Stint(stint);
              totalStints++;
            }

            const weatherRes = await fetch(`${OPENF1_BASE}/weather?session_key=${sessionKey}`);
            const weatherData = await weatherRes.json();
            for (const w of weatherData) {
              const weather: OpenF1Weather = {
                id: `weather_${sessionKey}_${new Date(w.date).getTime()}`,
                session_key: sessionKey,
                date: w.date,
                air_temperature: w.air_temperature,
                track_temperature: w.track_temperature,
                humidity: w.humidity,
                rainfall: w.rainfall,
                wind_speed: w.wind_speed,
                wind_direction: w.wind_direction
              };
              await db.saveOpenF1Weather(weather);
              totalWeather++;
            }

            const lapsRes = await fetch(`${OPENF1_BASE}/laps?session_key=${sessionKey}`);
            const lapsData = await lapsRes.json();
            for (const l of lapsData) {
              const lap: OpenF1Lap = {
                id: `lap_${sessionKey}_${l.driver_number}_${l.lap_number}`,
                session_key: sessionKey,
                driver_number: l.driver_number,
                driver_id: numberToDriverId[String(l.driver_number)] || undefined,
                lap_number: l.lap_number,
                lap_time: l.lap_duration,
                sector_1_time: l.duration_sector_1,
                sector_2_time: l.duration_sector_2,
                sector_3_time: l.duration_sector_3,
                compound: l.compound || "",
                is_pit_out_lap: l.is_pit_out_lap || false
              };
              await db.saveOpenF1Lap(lap);
              totalLaps++;
            }

            const radioRes = await fetch(`${OPENF1_BASE}/team_radio?session_key=${sessionKey}`);
            const radioData = await radioRes.json();
            for (const r of radioData) {
              const radio: OpenF1TeamRadio = {
                id: `radio_${sessionKey}_${r.driver_number}_${new Date(r.date || r.recording_url || Date.now()).getTime()}`,
                session_key: sessionKey,
                driver_number: r.driver_number,
                driver_id: numberToDriverId[String(r.driver_number)] || undefined,
                date: r.date,
                lap_number: r.lap_number,
                transcript: r.transcript || r.message || "",
                url: r.recording_url || ""
              };
              await db.saveOpenF1TeamRadio(radio);
              totalRadio++;
            }
          }

          appendLog(`  ${meeting.meeting_name || meeting.country_name}: ${sessions.length} sessions imported`);
        }

        appendLog(`OpenF1 import complete: ${totalSessions} sessions, ${totalStints} stints, ${totalWeather} weather records, ${totalLaps} laps, ${totalRadio} radio messages`);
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
    <div id="admin-import-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#14181C" }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        <Link to="/admin" className="inline-flex items-center space-x-2 text-xs text-[#8899a6] hover:text-white mb-6 uppercase tracking-wider group font-semibold">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Admin Hub</span>
        </Link>

        <div className="border border-white/5 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6" style={{ backgroundColor: "#1A1C23", padding: "1.5rem" }}>
          <div>
            <span className="inline-flex items-center space-x-1 border border-f1/20 text-f1 text-[10px] font-black uppercase tracking-widest px-2.5 py-1" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
              <Globe className="w-3.5 h-3.5" />
              <span>Jolpica/Ergast API Connection</span>
            </span>
            <h1 className="font-display font-bold text-2xl text-white mt-3 uppercase tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              Ingest API Data
            </h1>
            <p className="text-[#8899a6] text-xs mt-2 tracking-wide font-light max-w-md">
              Synchronize internal database storage directly with real-world historic F1 seasons data using live, standard API JSON schemas.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-[#8899a6] text-xs">Season:</span>
            <select
              value={targetSeason}
              onChange={(e) => setTargetSeason(Number(e.target.value))}
              disabled={isImporting}
              className="bg-black/50 border border-white/15 text-xs text-white px-3 py-2 font-mono font-bold focus:outline-none focus:border-f1 disabled:opacity-40 rounded-sm"
            >
              {SEASON_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <h2 className="font-display font-semibold text-xs text-[#8899a6] uppercase tracking-widest mb-4" style={{ fontFamily: "var(--font-display)" }}>
          Data Entities
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          
          <button
            onClick={() => executeApiImport("drivers")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Shield className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Drivers</span>
          </button>

          <button
            onClick={() => executeApiImport("constructors")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Layers className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Teams</span>
          </button>

          <button
            onClick={() => executeApiImport("circuits")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Globe className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Circuits</span>
          </button>

          <button
            onClick={() => executeApiImport("races")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Database className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Import Races</span>
          </button>

          <button
            onClick={() => executeApiImport("results")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <CheckCircle className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Race Results</span>
          </button>

          <button
            onClick={() => executeApiImport("sprint")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Zap className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Sprint Results</span>
          </button>

          <button
            onClick={() => executeApiImport("qualifying")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Flag className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Qualifying</span>
          </button>

          <button
            onClick={() => executeApiImport("driverstandings")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Trophy className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Driver Standings</span>
          </button>

          <button
            onClick={() => executeApiImport("constructorstandings")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <BarChart3 className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Constructor Standings</span>
          </button>

          <button
            onClick={() => executeApiImport("pitstops")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <Wrench className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">Pitstops</span>
          </button>

          <button
            onClick={() => executeApiImport("openf1")}
            disabled={isImporting}
            className="p-4 border border-white/5 hover:bg-white/5 hover:border-white/10 text-center flex flex-col items-center justify-center shrink-0 disabled:opacity-30 cursor-pointer group" style={{ backgroundColor: "#1A1C23" }}
          >
            <CloudSun className="w-5 h-5 text-f1 mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-white">OpenF1 Data</span>
          </button>

        </div>

        <div className="border border-white/10 flex flex-col h-[400px]" style={{ backgroundColor: "#000000" }}>
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between" style={{ backgroundColor: "#1A1C23" }}>
            <div className="flex items-center space-x-2">
              <Code className="w-4 h-4 text-f1" />
              <span className="text-xs font-bold text-gray-300">Live Ingestion Terminal</span>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className={`w-2 h-2 rounded-full ${
                importStatus === "running" ? "bg-yellow-500 animate-pulse"
                : importStatus === "success" ? "bg-green-500"
                : importStatus === "error" ? "bg-f1"
                : "bg-gray-600"
              }`} />
              <span className="text-[10px] uppercase font-bold text-[#8899a6]">{importStatus}</span>
            </div>
          </div>

          <div className="flex-grow p-4 overflow-y-auto font-mono text-xs text-[#8899a6] space-y-1 select-text" style={{ backgroundColor: "#050508" }}>
            {importLogs.length > 0 ? (
              importLogs.map((log, index) => (
                <div key={index} className="leading-relaxed hover:bg-white/5 py-0.5 px-1 transition-colors">
                  {log}
                </div>
              ))
            ) : (
              <div className="text-center py-24 text-[#8899a6]">
                <span>TERMINAL OFFLINE. Trigger any import action above.</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
