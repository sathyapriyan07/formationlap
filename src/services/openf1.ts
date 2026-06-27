const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/openf1";

export interface OpenF1ApiResponse<T> {
  success: boolean;
  message: string;
  data: T[];
}

export interface WeatherData {
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  trackTemperature: number | null;
  rainfall: number | null;
  meetingKey: number;
  sessionKey: number;
}

export interface SessionData {
  sessionKey: number;
  sessionName: string;
  sessionType: string;
  dateStart: string;
  dateEnd: string;
  meetingKey: number;
  circuitShortName: string;
  countryName: string;
}

export interface LapData {
  lapNumber: number;
  driverNumber: number;
  lapDuration: number | null;
  stintNumber: number;
  sessionKey: number;
}

export interface StintData {
  stintNumber: number;
  driverNumber: number;
  lapStart: number;
  lapEnd: number;
  compound: string;
  tyreAgeAtStart: number;
  sessionKey: number;
}

export interface PitStopData {
  pitDuration: number | null;
  lapNumber: number;
  driverNumber: number;
  sessionKey: number;
  meetingKey: number;
}

export interface DriverData {
  driverNumber: number;
  fullName: string;
  nameAcronym: string;
  teamName: string;
  teamColour: string;
  countryCode: string;
  headshotUrl: string;
  sessionKey: number;
}

export interface TeamRadioData {
  driverNumber: number;
  recordingUrl: string;
  date: string;
  sessionKey: number;
}

export interface LocationData {
  driverNumber: number;
  date: string;
  x: number;
  y: number;
  z: number;
  sessionKey: number;
}

export interface IntervalData {
  driverNumber: number;
  gapToLeader: number | null;
  interval: number | null;
  position: number;
  sessionKey: number;
}

export interface CarDataPoint {
  driverNumber: number;
  brake: number;
  throttle: number;
  rpm: number;
  speed: number;
  drs: number;
  gear: number;
  date: string;
  sessionKey: number;
}

export interface RaceControlMessage {
  category: string;
  flag: string;
  driverNumber: number | null;
  lapNumber: number | null;
  message: string;
  date: string;
  scope: string;
  sessionKey: number;
}

export interface MeetingData {
  meetingKey: number;
  meetingName: string;
  location: string;
  countryName: string;
  countryCode: string;
  dateStart: string;
  dateEnd: string;
  circuitShortName: string;
}

class OpenF1Client {
  private readonly base: string;

  constructor(base: string) {
    this.base = base;
  }

  private async request<T>(endpoint: string, params: Record<string, string | undefined>, signal?: AbortSignal): Promise<OpenF1ApiResponse<T>> {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v!)}`)
      .join("&");
    const fullUrl = `${this.base}/${endpoint}${query ? `?${query}` : ""}`;

    try {
      const response = await fetch(fullUrl, { signal });

      if (!response.ok) {
        let message = `Request failed: ${response.status} ${response.statusText}`;
        try {
          const json = await response.json() as Partial<OpenF1ApiResponse<T>> & { message?: string };
          if (json?.message) {
            message = json.message;
          }
        } catch {
          // Keep the HTTP status text when the body is not JSON.
        }
        return { success: false, message, data: [] };
      }

      const json = await response.json() as OpenF1ApiResponse<T>;
      return json;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return { success: false, message: "Request aborted", data: [] };
      }
      return { success: false, message: err instanceof Error ? err.message : "Unknown error", data: [] };
    }
  }

  getWeather(params: { meeting_key?: string; session_key?: string } = {}, signal?: AbortSignal) {
    return this.request<WeatherData>("weather", params, signal);
  }

  getSessions(params: { meeting_key?: string; session_key?: string } = {}, signal?: AbortSignal) {
    return this.request<SessionData>("sessions", params, signal);
  }

  getLaps(params: { session_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<LapData>("laps", params, signal);
  }

  getStints(params: { session_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<StintData>("stints", params, signal);
  }

  getPitStops(params: { session_key?: string; driver_number?: string; meeting_key?: string } = {}, signal?: AbortSignal) {
    return this.request<PitStopData>("pit", params, signal);
  }

  getDrivers(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<DriverData>("drivers", params, signal);
  }

  getTeamRadio(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<TeamRadioData>("team-radio", params, signal);
  }

  getLocation(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<LocationData>("location", params, signal);
  }

  getIntervals(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<IntervalData>("intervals", params, signal);
  }

  getCarData(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}, signal?: AbortSignal) {
    return this.request<CarDataPoint>("car-data", params, signal);
  }

  getRaceControl(params: { session_key?: string; meeting_key?: string } = {}, signal?: AbortSignal) {
    return this.request<RaceControlMessage>("race-control", params, signal);
  }

  getMeetings(params: { meeting_key?: string; year?: string } = {}, signal?: AbortSignal) {
    return this.request<MeetingData>("meetings", params, signal);
  }
}

export const openf1 = new OpenF1Client(API_BASE);
