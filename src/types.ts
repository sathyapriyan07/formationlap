export interface Driver {
  id: string; // e.g. "verstappen"
  givenName: string;
  familyName: string;
  code: string; // e.g. "VER"
  permanentNumber: string; // e.g. "33" or "1"
  nationality: string;
  nationalityImageUrl?: string;
  dateOfBirth: string;
  biography: string;
  imageUrl: string;
  imageUrlOdd?: string;
  imageUrlEven?: string;
  poleImageUrl?: string;
  bannerUrl?: string;
  numberLogoUrl?: string;
  featured: boolean;
  // Stats
  wins: number;
  podiums: number;
  poles: number;
  championships: number;
  points: number;
  position?: number; // active standings positioning
}

export interface Constructor {
  id: string; // e.g. "red_bull"
  name: string;
  nationality: string;
  nationalityImageUrl?: string;
  biography: string;
  imageUrl: string;
  logoUrl: string;
  bannerUrl?: string;
  colorCode: string; // HEX code for borders/bars, e.g. "#0600EF"
  featured: boolean;
  // Stats
  wins: number;
  poles?: number;
  championships: number;
  points: number;
  position?: number; // active standings positioning
}

export interface Circuit {
  id: string; // e.g. "monaco"
  name: string;
  locality: string;
  country: string;
  lengthKm: number;
  turns: number;
  lapRecordTime: string;
  lapRecordHolder: string;
  lapRecordYear: string;
  imageUrl: string;
  heroImageUrl?: string;
  mapSvg?: string; // Inline SVG layout or simple outline
  biography: string;
  featured: boolean;
}

export interface RaceSchedule {
  fp1?: string; // Date/time string
  fp2?: string;
  fp3?: string;
  qualifying: string;
  sprint?: string;
  race: string;
}

export interface Race {
  id: string; // e.g. "2026_01"
  season: number; // e.g. 2026 or 2025
  round: number;
  name: string;
  circuitId: string;
  date: string; // "2026-03-02"
  time: string; // "15:00:00Z"
  schedule: RaceSchedule;
  featured: boolean;
  status: "upcoming" | "completed";
}

export interface RaceResult {
  id: string; // "result_id"
  raceId: string;
  driverId: string;
  constructorId: string;
  grid: number;
  position: number; // 999 for DNF/DSQ or matching post status
  positionText: string; // "1", "2", "DNF", "DSQ"
  points: number;
  time?: string; // e.g. "1:31:22.553"
  status: string; // "Finished", "Collision", "Engine", etc.
  fastestLapRank?: number; // e.g. 1
  fastestLapTime?: string; // e.g. "1:18.232"
  fastestLapSpeed?: string; // e.g. "242.115"
}

export interface PracticeResult {
  id: string;
  raceId: string;
  session: "FP1" | "FP2" | "FP3";
  driverId: string;
  constructorId: string;
  position: number;
  bestLap: string;
  gap: string;
  laps: number;
}

export interface SprintResult {
  id: string;
  raceId: string;
  driverId: string;
  constructorId: string;
  grid: number;
  position: number;
  positionText: string;
  points: number;
  time?: string;
  status: string;
}

export interface QualifyingResult {
  id: string;
  raceId: string;
  driverId: string;
  constructorId: string;
  position: number;
  q1?: string;
  q2?: string;
  q3?: string;
}

export interface PitStop {
  id: string;
  raceId: string;
  driverId: string;
  lap: number;
  stop: number;
  time: string;
  duration: string;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  isActive: boolean;
}

export interface ActiveUser {
  email: string;
  role: "admin" | "visitor";
}
