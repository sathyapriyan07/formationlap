export interface OpenF1Weather {
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  trackTemperature: number | null;
  rainfall: number | null;
  meetingKey: number;
  sessionKey: number;
}

export interface OpenF1Session {
  sessionKey: number;
  sessionName: string;
  sessionType: string;
  dateStart: string;
  dateEnd: string;
  meetingKey: number;
  circuitShortName: string;
  countryName: string;
}

export interface OpenF1Lap {
  lapNumber: number;
  driverNumber: number;
  lapDuration: number | null;
  lapTime: string | null;
  segmentTimes: (number | null)[];
  isPersonalBest: boolean;
  stintNumber: number;
  sessionKey: number;
}

export interface OpenF1Stint {
  stintNumber: number;
  driverNumber: number;
  lapStart: number;
  lapEnd: number;
  compound: string;
  tyreAgeAtStart: number;
  sessionKey: number;
}

export interface OpenF1PitStop {
  pitDuration: number | null;
  lapNumber: number;
  driverNumber: number;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1Driver {
  driverNumber: number;
  broadcastName: string;
  fullName: string;
  nameAcronym: string;
  teamName: string;
  teamColour: string;
  countryCode: string;
  headshotUrl: string;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1TeamRadio {
  driverNumber: number;
  recordingUrl: string;
  date: string;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1Location {
  driverNumber: number;
  date: string;
  x: number;
  y: number;
  z: number;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1Interval {
  driverNumber: number;
  gapToLeader: number | null;
  interval: number | null;
  position: number;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1CarData {
  driverNumber: number;
  brake: number;
  throttle: number;
  rpm: number;
  speed: number;
  drs: number;
  gear: number;
  date: string;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1RaceControl {
  category: string;
  flag: string;
  driverNumber: number | null;
  lapNumber: number | null;
  message: string;
  date: string;
  scope: string;
  sessionKey: number;
  meetingKey: number;
}

export interface OpenF1Meeting {
  meetingKey: number;
  meetingName: string;
  meetingOfficialName: string;
  location: string;
  countryName: string;
  countryCode: string;
  dateStart: string;
  dateEnd: string;
  circuitShortName: string;
  gmtOffset: string;
}

export interface OpenF1ApiResponse<T> {
  success: boolean;
  message: string;
  data: T[];
}
