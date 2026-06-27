import { useState, useEffect, useCallback, useRef } from "react";
import { openf1, type OpenF1ApiResponse, type WeatherData, type SessionData, type LapData, type StintData, type PitStopData, type DriverData, type TeamRadioData, type LocationData, type IntervalData, type CarDataPoint, type RaceControlMessage, type MeetingData } from "../services/openf1";

interface UseOpenF1Result<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

function useOpenF1<T>(
  fetcher: (signal: AbortSignal) => Promise<OpenF1ApiResponse<T>>,
  deps: unknown[]
): UseOpenF1Result<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshRef = useRef(0);

  const refresh = useCallback(() => {
    refreshRef.current += 1;
  }, []);

  useEffect(() => {
    const abortController = new AbortController();
    let cancelled = false;

    setLoading(true);
    setError(null);

    fetcher(abortController.signal)
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setError(res.success ? null : res.message);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled && !(err instanceof DOMException && err.name === "AbortError")) {
          setError(err instanceof Error ? err.message : "Unknown error");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      abortController.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, refreshRef.current]);

  return { data, loading, error, refresh };
}

export function useOpenF1Weather(params: { meeting_key?: string; session_key?: string } = {}) {
  return useOpenF1<WeatherData>(
    (signal) => openf1.getWeather(params, signal),
    [params.meeting_key, params.session_key]
  );
}

export function useOpenF1Sessions(params: { meeting_key?: string; session_key?: string } = {}) {
  return useOpenF1<SessionData>(
    (signal) => openf1.getSessions(params, signal),
    [params.meeting_key, params.session_key]
  );
}

export function useOpenF1Laps(params: { session_key?: string; driver_number?: string } = {}) {
  return useOpenF1<LapData>(
    (signal) => openf1.getLaps(params, signal),
    [params.session_key, params.driver_number]
  );
}

export function useOpenF1Stints(params: { session_key?: string; driver_number?: string } = {}) {
  return useOpenF1<StintData>(
    (signal) => openf1.getStints(params, signal),
    [params.session_key, params.driver_number]
  );
}

export function useOpenF1PitStops(params: { session_key?: string; driver_number?: string; meeting_key?: string } = {}) {
  return useOpenF1<PitStopData>(
    (signal) => openf1.getPitStops(params, signal),
    [params.session_key, params.driver_number, params.meeting_key]
  );
}

export function useOpenF1Drivers(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
  return useOpenF1<DriverData>(
    (signal) => openf1.getDrivers(params, signal),
    [params.session_key, params.meeting_key, params.driver_number]
  );
}

export function useOpenF1TeamRadio(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
  return useOpenF1<TeamRadioData>(
    (signal) => openf1.getTeamRadio(params, signal),
    [params.session_key, params.meeting_key, params.driver_number]
  );
}

export function useOpenF1Location(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
  return useOpenF1<LocationData>(
    (signal) => openf1.getLocation(params, signal),
    [params.session_key, params.meeting_key, params.driver_number]
  );
}

export function useOpenF1Intervals(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
  return useOpenF1<IntervalData>(
    (signal) => openf1.getIntervals(params, signal),
    [params.session_key, params.meeting_key, params.driver_number]
  );
}

export function useOpenF1CarData(params: { session_key?: string; meeting_key?: string; driver_number?: string } = {}) {
  return useOpenF1<CarDataPoint>(
    (signal) => openf1.getCarData(params, signal),
    [params.session_key, params.meeting_key, params.driver_number]
  );
}

export function useOpenF1RaceControl(params: { session_key?: string; meeting_key?: string } = {}) {
  return useOpenF1<RaceControlMessage>(
    (signal) => openf1.getRaceControl(params, signal),
    [params.session_key, params.meeting_key]
  );
}

export function useOpenF1Meetings(params: { meeting_key?: string; year?: string } = {}) {
  return useOpenF1<MeetingData>(
    (signal) => openf1.getMeetings(params, signal),
    [params.meeting_key, params.year]
  );
}
