import { Race, RaceResult } from "../types";

const FALLBACK_DRIVER_TEAMS: Record<string, string> = {
  albon: "williams",
  alonso: "aston_martin",
  antonelli: "mercedes",
  bearman: "haas",
  bortoleto: "sauber",
  colapinto: "alpine",
  gasly: "alpine",
  hadjar: "rb",
  hamilton: "ferrari",
  hulkenberg: "sauber",
  lawson: "rb",
  leclerc: "ferrari",
  norris: "mclaren",
  ocon: "haas",
  piastri: "mclaren",
  russell: "mercedes",
  sainz: "williams",
  stroll: "aston_martin",
  tsunoda: "red_bull",
  verstappen: "red_bull"
};

function raceSortValue(result: RaceResult, races: Race[]): number {
  const race = races.find((item) => item.id === result.raceId);
  if (race) return race.season * 100 + race.round;

  const match = result.raceId.match(/(\d{4})_(\d+)/);
  if (!match) return 0;
  return Number(match[1]) * 100 + Number(match[2]);
}

export function getDriverConstructorId(driverId: string, results: RaceResult[], races: Race[] = []): string | undefined {
  const latestResult = results
    .filter((result) => result.driverId === driverId && result.constructorId)
    .sort((a, b) => raceSortValue(b, races) - raceSortValue(a, races))[0];

  return latestResult?.constructorId || FALLBACK_DRIVER_TEAMS[driverId];
}

export function getConstructorDriverIds(constructorId: string, results: RaceResult[], races: Race[] = []): string[] {
  const latestByDriver = new Map<string, RaceResult>();

  for (const result of results) {
    const current = latestByDriver.get(result.driverId);
    if (!current || raceSortValue(result, races) > raceSortValue(current, races)) {
      latestByDriver.set(result.driverId, result);
    }
  }

  const linkedDriverIds = [...latestByDriver.values()]
    .filter((result) => result.constructorId === constructorId)
    .map((result) => result.driverId);

  if (linkedDriverIds.length > 0) return linkedDriverIds;

  return Object.entries(FALLBACK_DRIVER_TEAMS)
    .filter(([, teamId]) => teamId === constructorId)
    .map(([driverId]) => driverId);
}
