export interface Driver {
  id: string; // e.g. "verstappen"
  givenName: string;
  familyName: string;
  code: string; // e.g. "VER"
  permanentNumber: string; // e.g. "33" or "1"
  nationality: string;
  dateOfBirth: string;
  biography: string;
  imageUrl: string;
  imageUrlOdd?: string;
  imageUrlEven?: string;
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

// ─── OpenF1 Data Types ─────────────────────────────────────────

export interface OpenF1Session {
  session_key: number;
  meeting_key: number;
  race_id: string;
  session_name: string;
  session_type: string;
  date_start?: string;
  date_end?: string;
  gmt_offset?: string;
  location?: string;
}

export interface OpenF1Stint {
  id: string;
  session_key: number;
  driver_number: number;
  driver_id?: string;
  stint_number: number;
  lap_start: number;
  lap_end: number;
  compound: string;
  tire_age: number;
}

export interface OpenF1Weather {
  id: string;
  session_key: number;
  date: string;
  air_temperature?: number;
  track_temperature?: number;
  humidity?: number;
  rainfall?: boolean;
  wind_speed?: number;
  wind_direction?: number;
}

export interface OpenF1Lap {
  id: string;
  session_key: number;
  driver_number: number;
  driver_id?: string;
  lap_number: number;
  lap_time?: number;
  sector_1_time?: number;
  sector_2_time?: number;
  sector_3_time?: number;
  compound?: string;
  is_pit_out_lap?: boolean;
}

export interface OpenF1TeamRadio {
  id: string;
  session_key: number;
  driver_number: number;
  driver_id?: string;
  date: string;
  lap_number?: number;
  transcript: string;
  url?: string;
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
