import {
  OpenF1Weather,
  OpenF1Session,
  OpenF1Lap,
  OpenF1Stint,
  OpenF1PitStop,
  OpenF1Driver,
  OpenF1TeamRadio,
  OpenF1Location,
  OpenF1Interval,
  OpenF1CarData,
  OpenF1RaceControl,
  OpenF1Meeting,
} from "../types";

const OPENF1_BASE_URL = process.env.OPENF1_BASE_URL || "https://api.openf1.org/v1";
const OPENF1_TOKEN_URL = process.env.OPENF1_TOKEN_URL || "https://api.openf1.org/token";
const OPENF1_ACCESS_TOKEN = process.env.OPENF1_ACCESS_TOKEN || "";
const OPENF1_USERNAME = process.env.OPENF1_USERNAME || "";
const OPENF1_PASSWORD = process.env.OPENF1_PASSWORD || "";
const REQUEST_TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  data: T[];
  timestamp: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown[]>>();
const rateLimitThrottle = new Map<string, number>();
let cachedAccessToken: { token: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string | null> | null = null;

function cacheKey(endpoint: string, params: Record<string, string | undefined>): string {
  const sorted = Object.entries(params)
    .filter(([_, v]) => v !== undefined && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return `${endpoint}:${sorted}`;
}

function isTransientError(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function buildUrl(endpoint: string, params: Record<string, string | undefined>): string {
  const url = new URL(`${OPENF1_BASE_URL}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

function hasOpenF1Auth(): boolean {
  return Boolean(OPENF1_ACCESS_TOKEN || (OPENF1_USERNAME && OPENF1_PASSWORD));
}

async function getAccessToken(forceRefresh = false): Promise<string | null> {
  if (OPENF1_ACCESS_TOKEN) {
    return OPENF1_ACCESS_TOKEN;
  }

  if (!OPENF1_USERNAME || !OPENF1_PASSWORD) {
    return null;
  }

  if (!forceRefresh && cachedAccessToken && Date.now() < cachedAccessToken.expiresAt) {
    return cachedAccessToken.token;
  }

  if (!forceRefresh && tokenRequest) {
    return tokenRequest;
  }

  tokenRequest = (async () => {
    const body = new URLSearchParams();
    body.set("username", OPENF1_USERNAME);
    body.set("password", OPENF1_PASSWORD);

    const response = await fetch(OPENF1_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body,
    });

    if (!response.ok) {
      throw new Error(`OpenF1 token request failed: ${response.status} ${response.statusText}`);
    }

    const payload = await response.json() as { access_token?: string; expires_in?: string | number };
    const token = payload.access_token || "";
    const expiresIn = Number(payload.expires_in || 3600);

    if (!token) {
      throw new Error("OpenF1 token response did not include access_token");
    }

    cachedAccessToken = {
      token,
      expiresAt: Date.now() + Math.max(expiresIn - 60, 60) * 1000,
    };

    return token;
  })();

  try {
    return await tokenRequest;
  } finally {
    tokenRequest = null;
  }
}

async function buildHeaders(forceRefresh = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = { accept: "application/json" };
  const token = await getAccessToken(forceRefresh);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  headers: Record<string, string> = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function openF1Fetch<T>(
  endpoint: string,
  params: Record<string, string | undefined> = {}
): Promise<{ data: T[]; cached: boolean }> {
  const key = cacheKey(endpoint, params);

  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { data: cached.data as T[], cached: true };
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    const data = await inflight;
    return { data: data as T[], cached: false };
  }

  const url = buildUrl(endpoint, params);

  const lastCall = rateLimitThrottle.get(key);
  if (lastCall) {
    const elapsed = Date.now() - lastCall;
    if (elapsed < 200) {
      await new Promise((resolve) => setTimeout(resolve, 200 - elapsed));
    }
  }

  const startTime = Date.now();
  const promise = executeRequest<T>(endpoint, params, key, url, startTime);
  inflightRequests.set(key, promise as Promise<unknown[]>);

  try {
    const data = await promise;
    return { data, cached: false };
  } finally {
    inflightRequests.delete(key);
  }
}

async function executeRequest<T>(
  endpoint: string,
  params: Record<string, string | undefined>,
  key: string,
  url: string,
  startTime: number
): Promise<T[]> {
  const maxRetries = 1;
  const canRefreshAuth = hasOpenF1Auth();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      rateLimitThrottle.set(key, Date.now());

      const response = await fetchWithTimeout(url, REQUEST_TIMEOUT_MS, await buildHeaders(attempt > 0));

      const elapsed = Date.now() - startTime;
      const logLine = `[OpenF1] GET /${endpoint} ${JSON.stringify(params)} ${response.status} ${elapsed}ms`;
      if (response.ok) {
        console.log(logLine);
      } else {
        console.warn(logLine);
      }

      if (!response.ok) {
        if (response.status === 404) {
          cache.set(key, { data: [], timestamp: Date.now() });
          return [];
        }

        if (response.status === 401) {
          if (canRefreshAuth && attempt < maxRetries) {
            await getAccessToken(true).catch(() => null);
            continue;
          }

          throw new Error(
            "OpenF1 returned 401 Unauthorized. Configure OPENF1_ACCESS_TOKEN or OPENF1_USERNAME/OPENF1_PASSWORD in the backend environment."
          );
        }

        if (response.status === 429) {
          const retryAfter = response.headers.get("retry-after");
          const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1000;
          if (attempt < maxRetries) {
            await new Promise((resolve) => setTimeout(resolve, waitMs));
            continue;
          }
        }

        if (isTransientError(response.status) && attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          continue;
        }

        throw new Error(`OpenF1 returned ${response.status}: ${response.statusText}`);
      }

      const raw = await response.json() as Record<string, unknown>[];
      const normalized = normalizeResponse<T>(endpoint, raw);

      cache.set(key, { data: normalized, timestamp: Date.now() });
      return normalized;
    } catch (err) {
      if (attempt < maxRetries && err instanceof Error && err.name === "AbortError") {
        console.warn(`[OpenF1] GET /${endpoint} timed out, retrying (${attempt + 1}/${maxRetries})`);
        continue;
      }
      throw err;
    }
  }

  return [];
}

function normalizeResponse<T>(endpoint: string, raw: Record<string, unknown>[]): T[] {
  switch (endpoint) {
    case "weather":
      return raw.map(normalizeWeather) as unknown as T[];
    case "sessions":
      return raw.map(normalizeSession) as unknown as T[];
    case "laps":
      return raw.map(normalizeLap) as unknown as T[];
    case "stints":
      return raw.map(normalizeStint) as unknown as T[];
    case "pit":
      return raw.map(normalizePitStop) as unknown as T[];
    case "drivers":
      return raw.map(normalizeDriver) as unknown as T[];
    case "team_radio":
      return raw.map(normalizeTeamRadio) as unknown as T[];
    case "location":
      return raw.map(normalizeLocation) as unknown as T[];
    case "intervals":
      return raw.map(normalizeInterval) as unknown as T[];
    case "car_data":
      return raw.map(normalizeCarData) as unknown as T[];
    case "race_control":
      return raw.map(normalizeRaceControl) as unknown as T[];
    case "meetings":
      return raw.map(normalizeMeeting) as unknown as T[];
    default:
      return raw as unknown as T[];
  }
}

function normalizeWeather(raw: Record<string, unknown>): OpenF1Weather {
  return {
    temperature: (raw.air_temperature as number) ?? null,
    humidity: (raw.humidity as number) ?? null,
    windSpeed: (raw.wind_speed as number) ?? null,
    trackTemperature: (raw.track_temperature as number) ?? null,
    rainfall: (raw.rainfall as number) ?? null,
    meetingKey: raw.meeting_key as number,
    sessionKey: raw.session_key as number,
  };
}

function normalizeSession(raw: Record<string, unknown>): OpenF1Session {
  return {
    sessionKey: raw.session_key as number,
    sessionName: raw.session_name as string,
    sessionType: raw.session_type as string,
    dateStart: raw.date_start as string,
    dateEnd: raw.date_end as string,
    meetingKey: raw.meeting_key as number,
    circuitShortName: raw.circuit_short_name as string,
    countryName: raw.country_name as string,
  };
}

function normalizeLap(raw: Record<string, unknown>): OpenF1Lap {
  return {
    lapNumber: raw.lap_number as number,
    driverNumber: raw.driver_number as number,
    lapDuration: (raw.lap_duration as number) ?? null,
    lapTime: (raw.lap_time as string) ?? null,
    segmentTimes: (raw.segments as (number | null)[]) ?? [],
    isPersonalBest: raw.is_personal_best as boolean,
    stintNumber: raw.stint_number as number,
    sessionKey: raw.session_key as number,
  };
}

function normalizeStint(raw: Record<string, unknown>): OpenF1Stint {
  return {
    stintNumber: raw.stint_number as number,
    driverNumber: raw.driver_number as number,
    lapStart: raw.lap_start as number,
    lapEnd: raw.lap_end as number,
    compound: raw.compound as string,
    tyreAgeAtStart: raw.tyre_age_at_start as number,
    sessionKey: raw.session_key as number,
  };
}

function normalizePitStop(raw: Record<string, unknown>): OpenF1PitStop {
  return {
    pitDuration: (raw.pit_duration as number) ?? null,
    lapNumber: raw.lap_number as number,
    driverNumber: raw.driver_number as number,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeDriver(raw: Record<string, unknown>): OpenF1Driver {
  return {
    driverNumber: raw.driver_number as number,
    broadcastName: raw.broadcast_name as string,
    fullName: raw.full_name as string,
    nameAcronym: raw.name_acronym as string,
    teamName: raw.team_name as string,
    teamColour: raw.team_colour as string,
    countryCode: raw.country_code as string,
    headshotUrl: raw.headshot_url as string,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeTeamRadio(raw: Record<string, unknown>): OpenF1TeamRadio {
  return {
    driverNumber: raw.driver_number as number,
    recordingUrl: raw.recording_url as string,
    date: raw.date as string,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeLocation(raw: Record<string, unknown>): OpenF1Location {
  return {
    driverNumber: raw.driver_number as number,
    date: raw.date as string,
    x: raw.x as number,
    y: raw.y as number,
    z: raw.z as number,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeInterval(raw: Record<string, unknown>): OpenF1Interval {
  return {
    driverNumber: raw.driver_number as number,
    gapToLeader: (raw.gap_to_leader as number) ?? null,
    interval: (raw.interval as number) ?? null,
    position: raw.position as number,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeCarData(raw: Record<string, unknown>): OpenF1CarData {
  return {
    driverNumber: raw.driver_number as number,
    brake: raw.brake as number,
    throttle: raw.throttle as number,
    rpm: raw.rpm as number,
    speed: raw.speed as number,
    drs: raw.drs as number,
    gear: raw.gear as number,
    date: raw.date as string,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeRaceControl(raw: Record<string, unknown>): OpenF1RaceControl {
  return {
    category: raw.category as string,
    flag: raw.flag as string,
    driverNumber: (raw.driver_number as number) ?? null,
    lapNumber: (raw.lap_number as number) ?? null,
    message: raw.message as string,
    date: raw.date as string,
    scope: raw.scope as string,
    sessionKey: raw.session_key as number,
    meetingKey: raw.meeting_key as number,
  };
}

function normalizeMeeting(raw: Record<string, unknown>): OpenF1Meeting {
  return {
    meetingKey: raw.meeting_key as number,
    meetingName: raw.meeting_name as string,
    meetingOfficialName: raw.meeting_official_name as string,
    location: raw.location as string,
    countryName: raw.country_name as string,
    countryCode: raw.country_code as string,
    dateStart: raw.date_start as string,
    dateEnd: raw.date_end as string,
    circuitShortName: raw.circuit_short_name as string,
    gmtOffset: raw.gmt_offset as string,
  };
}

export function invalidateCache(): void {
  cache.clear();
}

export const openf1Service = {
  getWeather(params: { meeting_key?: string; session_key?: string } = {}) {
    return openF1Fetch<OpenF1Weather>("weather", params);
  },

  getSessions(params: { meeting_key?: string; session_key?: string } = {}) {
    return openF1Fetch<OpenF1Session>("sessions", params);
  },

  getLaps(params: { session_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1Lap>("laps", params);
  },

  getStints(params: { session_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1Stint>("stints", params);
  },

  getPitStops(params: { session_key?: string; driver_number?: string; meeting_key?: string } = {}) {
    return openF1Fetch<OpenF1PitStop>("pit", params);
  },

  getDrivers(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1Driver>("drivers", params);
  },

  getTeamRadio(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1TeamRadio>("team_radio", params);
  },

  getLocation(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1Location>("location", params);
  },

  getIntervals(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1Interval>("intervals", params);
  },

  getCarData(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
    return openF1Fetch<OpenF1CarData>("car_data", params);
  },

  getRaceControl(params: { session_key?: string; meeting_key?: string } = {}) {
    return openF1Fetch<OpenF1RaceControl>("race_control", params);
  },

  getMeetings(params: { meeting_key?: string; year?: string } = {}) {
    return openF1Fetch<OpenF1Meeting>("meetings", params);
  },
};
