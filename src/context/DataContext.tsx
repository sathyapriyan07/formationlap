import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { db } from "../lib/db";
import { Driver, Constructor, Race, RaceResult, SprintResult, Circuit, QualifyingResult } from "../types";

interface DataContextType {
  drivers: Driver[];
  constructors: Constructor[];
  races: Race[];
  results: RaceResult[];
  sprintResults: SprintResult[];
  circuits: Circuit[];
  qualifyingResults: QualifyingResult[];
  loading: boolean;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Omit<DataContextType, "loading" | "refresh">>({
    drivers: [], constructors: [], races: [], results: [], sprintResults: [], circuits: [], qualifyingResults: [],
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [drivers, constructors, races, results, sprintResults, circuits, qualifyingResults] = await Promise.all([
        db.getDrivers(), db.getConstructors(), db.getRaces(), db.getResults(), db.getSprintResults(), db.getCircuits(), db.getQualifyingResults(),
      ]);
      setData({ drivers, constructors, races, results, sprintResults, circuits, qualifyingResults });
    } catch (err) {
      console.error("DataContext load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DataContext.Provider value={{ ...data, loading, refresh: load }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}
