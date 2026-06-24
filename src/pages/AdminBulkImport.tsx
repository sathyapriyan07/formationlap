import { useState, useRef, useCallback, DragEvent, ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, RaceResult, SprintResult, QualifyingResult, PitStop, HeroBanner } from "../types";
import { ArrowLeft, Upload, FileJson, FileSpreadsheet, Download, CheckCircle, AlertTriangle, Loader, Eye, Code } from "lucide-react";

type EntityType = "drivers" | "constructors" | "circuits" | "races" | "results" | "sprint_results" | "qualifying" | "pitstops" | "banners";

interface EntityDef {
  key: EntityType;
  label: string;
  icon: string;
  template: Record<string, string>;
}

const ENTITIES: EntityDef[] = [
  {
    key: "drivers",
    label: "Drivers",
    icon: "Shield",
    template: {
      id: "verstappen",
      givenName: "Max",
      familyName: "Verstappen",
      code: "VER",
      permanentNumber: "1",
      nationality: "Dutch",
      dateOfBirth: "1997-09-30",
      biography: "Four-time World Champion...",
      imageUrl: "https://...",
      wins: "0", podiums: "0", poles: "0", championships: "0", points: "0"
    }
  },
  {
    key: "constructors",
    label: "Teams",
    icon: "Layers",
    template: {
      id: "red_bull",
      name: "Red Bull Racing",
      nationality: "Austrian",
      biography: "Top constructor...",
      imageUrl: "https://...",
      logoUrl: "https://...",
      colorCode: "#3671C6",
      wins: "0", championships: "0", points: "0"
    }
  },
  {
    key: "circuits",
    label: "Circuits",
    icon: "MapPin",
    template: {
      id: "monaco",
      name: "Circuit de Monaco",
      locality: "Monte Carlo",
      country: "Monaco",
      lengthKm: "3.337",
      turns: "19",
      lapRecordTime: "1:12.909",
      lapRecordHolder: "Lewis Hamilton",
      lapRecordYear: "2021",
      imageUrl: "https://...",
      biography: "Historic street circuit..."
    }
  },
  {
    key: "races",
    label: "Races",
    icon: "Calendar",
    template: {
      id: "2025_01",
      season: "2025",
      round: "1",
      name: "Australian Grand Prix",
      circuitId: "albert_park",
      date: "2025-03-16",
      time: "06:00:00Z",
      status: "completed"
    }
  },
  {
    key: "results",
    label: "Race Results",
    icon: "CheckCircle",
    template: {
      id: "res_2025_01_1_verstappen",
      raceId: "2025_01",
      driverId: "verstappen",
      constructorId: "red_bull",
      grid: "1",
      position: "1",
      positionText: "1",
      points: "25",
      status: "Finished"
    }
  },
  {
    key: "sprint_results",
    label: "Sprint Results",
    icon: "Zap",
    template: {
      id: "spr_2025_01_1_verstappen",
      raceId: "2025_01",
      driverId: "verstappen",
      constructorId: "red_bull",
      grid: "1",
      position: "1",
      positionText: "1",
      points: "8",
      status: "Finished"
    }
  },
  {
    key: "qualifying",
    label: "Qualifying",
    icon: "Flag",
    template: {
      id: "qual_2025_01_1_verstappen",
      raceId: "2025_01",
      driverId: "verstappen",
      constructorId: "red_bull",
      position: "1",
      q1: "1:16.5",
      q2: "1:15.9",
      q3: "1:15.1"
    }
  },
  {
    key: "pitstops",
    label: "Pit Stops",
    icon: "Wrench",
    template: {
      id: "pit_2025_01_verstappen_1_18",
      raceId: "2025_01",
      driverId: "verstappen",
      lap: "18",
      stop: "1",
      time: "14:30:00",
      duration: "22.4"
    }
  },
  {
    key: "banners",
    label: "Hero Banners",
    icon: "Flame",
    template: {
      id: "banner_1",
      title: "2025 Season",
      subtitle: "The battle begins",
      imageUrl: "https://...",
      linkUrl: "/races",
      isActive: "true"
    }
  }
];

function csvEscape(val: string): string {
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function generateCSVTemplate(entity: EntityDef): string {
  const headers = Object.keys(entity.template);
  const headerLine = headers.join(",");
  const valueLine = headers.map(h => csvEscape(String(entity.template[h]))).join(",");
  return headerLine + "\n" + valueLine + "\n";
}

function generateJSONTemplate(entity: EntityDef): string {
  const obj: Record<string, string> = {};
  for (const [k, v] of Object.entries(entity.template)) {
    if (!isNaN(Number(v)) && v !== "") {
      obj[k] = isNaN(Number(v)) ? v : Number(v) as any;
    } else {
      obj[k] = v;
    }
  }
  return JSON.stringify([obj], null, 2);
}

function inferNumeric(value: string): string | number | boolean {
  if (value === "" || value === undefined || value === null) return value;
  const trimmed = value.trim();
  if (trimmed === "") return trimmed;
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== "") return num;
  if (trimmed.toLowerCase() === "true") return true;
  if (trimmed.toLowerCase() === "false") return false;
  return trimmed;
}

function parseCSV(text: string): Record<string, any>[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim());
  const result: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;

    for (const ch of lines[i]) {
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    values.push(current.trim());

    if (values.length === headers.length && values.some(v => v !== "")) {
      const row: Record<string, any> = {};
      for (let j = 0; j < headers.length; j++) {
        row[headers[j]] = inferNumeric(values[j] || "");
      }
      result.push(row);
    }
  }

  return result;
}

function parseJSON(text: string): Record<string, any>[] {
  const data = JSON.parse(text);
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const found = Object.values(data).find(v => Array.isArray(v));
    if (found) return found as Record<string, any>[];
    return [data];
  }
  return [];
}

async function bulkImport(
  entity: EntityType,
  records: Record<string, any>[],
  appendLog: (msg: string) => void
): Promise<{ success: number; errors: number }> {
  let success = 0;
  let errors = 0;

  for (let i = 0; i < records.length; i++) {
    try {
      const record = records[i];
      const index = i + 1;

      switch (entity) {
        case "drivers": {
          const driver: Driver = {
            id: String(record.id || ""),
            givenName: String(record.givenName || record.given_name || ""),
            familyName: String(record.familyName || record.family_name || ""),
            code: String(record.code || ""),
            permanentNumber: String(record.permanentNumber || record.permanent_number || record.number || "0"),
            nationality: String(record.nationality || ""),
            dateOfBirth: String(record.dateOfBirth || record.date_of_birth || ""),
            biography: String(record.biography || record.bio || ""),
            imageUrl: String(record.imageUrl || record.image_url || ""),
            imageUrlOdd: record.imageUrlOdd || record.image_url_odd || undefined,
            imageUrlEven: record.imageUrlEven || record.image_url_even || undefined,
            bannerUrl: record.bannerUrl || record.banner_url || undefined,
            numberLogoUrl: record.numberLogoUrl || record.number_logo_url || undefined,
            featured: Boolean(record.featured),
            wins: Number(record.wins || 0),
            podiums: Number(record.podiums || 0),
            poles: Number(record.poles || 0),
            championships: Number(record.championships || 0),
            points: Number(record.points || 0),
            position: record.position ? Number(record.position) : undefined
          };
          await db.saveDriver(driver);
          appendLog(`[${index}/${records.length}] Driver: ${driver.givenName} ${driver.familyName} (${driver.id})`);
          break;
        }

        case "constructors": {
          const team: Constructor = {
            id: String(record.id || ""),
            name: String(record.name || ""),
            nationality: String(record.nationality || ""),
            biography: String(record.biography || record.bio || ""),
            imageUrl: String(record.imageUrl || record.image_url || ""),
            logoUrl: String(record.logoUrl || record.logo_url || ""),
            bannerUrl: record.bannerUrl || record.banner_url || undefined,
            colorCode: String(record.colorCode || record.color_code || "#FFFFFF"),
            featured: Boolean(record.featured),
            wins: Number(record.wins || 0),
            poles: record.poles ? Number(record.poles) : undefined,
            championships: Number(record.championships || 0),
            points: Number(record.points || 0),
            position: record.position ? Number(record.position) : undefined
          };
          await db.saveConstructor(team);
          appendLog(`[${index}/${records.length}] Constructor: ${team.name} (${team.id})`);
          break;
        }

        case "circuits": {
          const circuit: Circuit = {
            id: String(record.id || ""),
            name: String(record.name || ""),
            locality: String(record.locality || ""),
            country: String(record.country || ""),
            lengthKm: Number(record.lengthKm || record.length_km || 0),
            turns: Number(record.turns || 0),
            lapRecordTime: String(record.lapRecordTime || record.lap_record_time || ""),
            lapRecordHolder: String(record.lapRecordHolder || record.lap_record_holder || ""),
            lapRecordYear: String(record.lapRecordYear || record.lap_record_year || ""),
            imageUrl: String(record.imageUrl || record.image_url || ""),
            mapSvg: record.mapSvg || record.map_svg || undefined,
            biography: String(record.biography || record.bio || ""),
            featured: Boolean(record.featured)
          };
          await db.saveCircuit(circuit);
          appendLog(`[${index}/${records.length}] Circuit: ${circuit.name} (${circuit.id})`);
          break;
        }

        case "races": {
          const race: Race = {
            id: String(record.id || ""),
            season: Number(record.season || 0),
            round: Number(record.round || 0),
            name: String(record.name || ""),
            circuitId: String(record.circuitId || record.circuit_id || ""),
            date: String(record.date || ""),
            time: String(record.time || "14:00:00Z"),
            schedule: record.schedule || {
              qualifying: record.qualifying_date || record.date || "",
              sprint: record.sprint_date || undefined,
              race: record.date || ""
            },
            featured: Boolean(record.featured),
            status: (record.status || "upcoming") as "upcoming" | "completed"
          };
          await db.saveRace(race);
          appendLog(`[${index}/${records.length}] Race: ${race.name} (${race.id})`);
          break;
        }

        case "results": {
          const result: RaceResult = {
            id: String(record.id || `res_${record.raceId}_${record.position}_${record.driverId}`),
            raceId: String(record.raceId || record.race_id || ""),
            driverId: String(record.driverId || record.driver_id || ""),
            constructorId: String(record.constructorId || record.constructor_id || ""),
            grid: Number(record.grid || 0),
            position: Number(record.position || 999),
            positionText: String(record.positionText || record.position_text || String(record.position || "DNF")),
            points: Number(record.points || 0),
            time: record.time || record.time ? String(record.time) : undefined,
            status: String(record.status || "Finished"),
            fastestLapRank: record.fastestLapRank || record.fastest_lap_rank ? Number(record.fastestLapRank || record.fastest_lap_rank) : undefined,
            fastestLapTime: record.fastestLapTime || record.fastest_lap_time ? String(record.fastestLapTime || record.fastest_lap_time) : undefined,
            fastestLapSpeed: record.fastestLapSpeed || record.fastest_lap_speed ? String(record.fastestLapSpeed || record.fastest_lap_speed) : undefined
          };
          await db.saveResult(result);
          appendLog(`[${index}/${records.length}] Result: ${result.driverId} P${result.position} at ${result.raceId}`);
          break;
        }

        case "sprint_results": {
          const sprint: SprintResult = {
            id: String(record.id || `spr_${record.raceId}_${record.position}_${record.driverId}`),
            raceId: String(record.raceId || record.race_id || ""),
            driverId: String(record.driverId || record.driver_id || ""),
            constructorId: String(record.constructorId || record.constructor_id || ""),
            grid: Number(record.grid || 0),
            position: Number(record.position || 999),
            positionText: String(record.positionText || record.position_text || String(record.position || "DNF")),
            points: Number(record.points || 0),
            time: record.time ? String(record.time) : undefined,
            status: String(record.status || "Finished")
          };
          await db.saveSprintResult(sprint);
          appendLog(`[${index}/${records.length}] Sprint: ${sprint.driverId} P${sprint.position} at ${sprint.raceId}`);
          break;
        }

        case "qualifying": {
          const qual: QualifyingResult = {
            id: String(record.id || `qual_${record.raceId}_${record.position}_${record.driverId}`),
            raceId: String(record.raceId || record.race_id || ""),
            driverId: String(record.driverId || record.driver_id || ""),
            constructorId: String(record.constructorId || record.constructor_id || ""),
            position: Number(record.position || 0),
            q1: record.q1 ? String(record.q1) : undefined,
            q2: record.q2 ? String(record.q2) : undefined,
            q3: record.q3 ? String(record.q3) : undefined
          };
          await db.saveQualifyingResult(qual);
          appendLog(`[${index}/${records.length}] Qualifying: ${qual.driverId} P${qual.position} at ${qual.raceId}`);
          break;
        }

        case "pitstops": {
          const pit: PitStop = {
            id: String(record.id || `pit_${record.raceId}_${record.driverId}_${record.stop}_${record.lap}`),
            raceId: String(record.raceId || record.race_id || ""),
            driverId: String(record.driverId || record.driver_id || ""),
            lap: Number(record.lap || 0),
            stop: Number(record.stop || 1),
            time: String(record.time || ""),
            duration: String(record.duration || "")
          };
          await db.savePitStop(pit);
          appendLog(`[${index}/${records.length}] Pitstop: ${pit.driverId} Lap ${pit.lap} (${pit.duration}s)`);
          break;
        }

        case "banners": {
          const banner: HeroBanner = {
            id: String(record.id || ""),
            title: String(record.title || ""),
            subtitle: String(record.subtitle || ""),
            imageUrl: String(record.imageUrl || record.image_url || ""),
            linkUrl: String(record.linkUrl || record.link_url || ""),
            isActive: Boolean(record.isActive || record.is_active)
          };
          await db.saveHeroBanner(banner);
          appendLog(`[${index}/${records.length}] Banner: ${banner.title}`);
          break;
        }
      }

      success++;
    } catch (err: any) {
      appendLog(`  ERROR row ${i + 1}: ${err.message || err}`);
      errors++;
    }
  }

  return { success, errors };
}

export default function AdminBulkImport() {
  const [entityType, setEntityType] = useState<EntityType>("drivers");
  const [fileContent, setFileContent] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [fileFormat, setFileFormat] = useState<"json" | "csv" | null>(null);
  const [parsedRecords, setParsedRecords] = useState<Record<string, any>[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const appendLog = useCallback((msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  const handleFile = useCallback((file: File) => {
    setFileName(file.name);
    setImportResult(null);
    setLogs([]);

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "csv") setFileFormat("csv");
    else if (ext === "json") setFileFormat("json");
    else {
      appendLog(`Unsupported file format: .${ext}. Please use .json or .csv`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setFileContent(text);
      try {
        let records: Record<string, any>[];
        if (ext === "csv") {
          records = parseCSV(text);
        } else {
          records = parseJSON(text);
        }
        setParsedRecords(records);
        appendLog(`Parsed ${records.length} records from ${file.name}`);
        if (records.length === 0) {
          appendLog("WARNING: No records found in file. Check the format.");
        } else {
          setShowPreview(true);
        }
      } catch (err: any) {
        appendLog(`Parse error: ${err.message || err}`);
        setParsedRecords([]);
      }
    };
    reader.readAsText(file);
  }, [appendLog]);

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const downloadTemplate = (format: "json" | "csv") => {
    const entity = ENTITIES.find(e => e.key === entityType)!;
    const content = format === "csv" ? generateCSVTemplate(entity) : generateJSONTemplate(entity);
    const mime = format === "csv" ? "text/csv" : "application/json";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entityType}_template.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (parsedRecords.length === 0) return;
    setImporting(true);
    setImportResult(null);
    setLogs([]);
    appendLog(`Starting bulk import of ${parsedRecords.length} ${entityType} records...`);

    const result = await bulkImport(entityType, parsedRecords, appendLog);
    setImportResult(result);

    if (result.errors === 0) {
      appendLog(`SUCCESS: All ${result.success} records imported.`);
    } else {
      appendLog(`COMPLETED: ${result.success} imported, ${result.errors} errors.`);
    }

    setImporting(false);
  };

  const entity = ENTITIES.find(e => e.key === entityType)!;
  const previewFields = entity ? Object.keys(entity.template).slice(0, 6) : [];
  const previewRecords = parsedRecords.slice(0, 5);

  return (
    <div id="admin-bulk-import-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6">

        <Link to="/admin" className="inline-flex items-center space-x-2 text-xs text-[#A1A1AA] hover:text-white mb-6 uppercase tracking-wider group font-semibold">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Admin Hub</span>
        </Link>

        <div className="border border-white/5 mb-8" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <span className="inline-flex items-center space-x-1 border border-f1/20 text-f1 text-[10px] font-black uppercase tracking-widest px-2.5 py-1" style={{ backgroundColor: "rgba(232, 0, 45, 0.1)" }}>
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk File Import</span>
              </span>
              <h1 className="font-display font-bold text-2xl text-white mt-3 uppercase tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                Bulk Data Import
              </h1>
              <p className="text-[#A1A1AA] text-xs mt-2 tracking-wide font-light max-w-lg">
                Upload a CSV or JSON file to bulk-import records into the database. Download a template to ensure correct field mapping.
              </p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <span className="text-[#A1A1AA] text-xs">Entity:</span>
              <select
                value={entityType}
                onChange={(e) => { setEntityType(e.target.value as EntityType); setParsedRecords([]); setFileContent(""); setFileName(""); setShowPreview(false); setImportResult(null); }}
                disabled={importing}
                className="bg-black/50 border border-white/15 text-xs text-white px-3 py-2 font-mono font-bold focus:outline-none focus:border-f1 disabled:opacity-40 rounded-sm"
              >
                {ENTITIES.map((e) => (
                  <option key={e.key} value={e.key}>{e.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-3 mt-4">
            <span className="text-[#A1A1AA] text-[10px] uppercase tracking-widest font-bold">Template:</span>
            <button onClick={() => downloadTemplate("json")} className="inline-flex items-center space-x-1 text-[10px] text-white bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 transition-colors font-bold uppercase tracking-wider rounded-sm">
              <FileJson className="w-3 h-3" />
              <span>JSON</span>
            </button>
            <button onClick={() => downloadTemplate("csv")} className="inline-flex items-center space-x-1 text-[10px] text-white bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 transition-colors font-bold uppercase tracking-wider rounded-sm">
              <FileSpreadsheet className="w-3 h-3" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div
          ref={dropRef}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed transition-colors mb-8 ${dragOver ? "border-f1 bg-f1/5" : "border-white/10 hover:border-white/30"} ${fileName ? "py-6" : "py-16"}`}
          style={{ backgroundColor: dragOver ? "rgba(225, 6, 0, 0.05)" : "rgba(17, 17, 17, 0.5)" }}
        >
          <div className="flex flex-col items-center justify-center text-center px-6">
            {fileName ? (
              <div className="flex flex-col items-center space-y-3">
                <div className="p-3 border border-white/10" style={{ backgroundColor: "#111111" }}>
                  {fileFormat === "json" ? <FileJson className="w-8 h-8 text-f1" /> : <FileSpreadsheet className="w-8 h-8 text-f1" />}
                </div>
                <p className="text-sm font-bold text-white">{fileName}</p>
                <p className="text-xs text-[#A1A1AA]">{parsedRecords.length} records parsed</p>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => { setFileName(""); setFileContent(""); setParsedRecords([]); setShowPreview(false); setImportResult(null); }}
                    className="text-[10px] text-[#A1A1AA] hover:text-white underline uppercase tracking-wider"
                  >
                    Remove
                  </button>
                  <label className="text-[10px] text-f1 hover:text-f1-hover underline uppercase tracking-wider cursor-pointer">
                    Choose different file
                    <input type="file" accept=".json,.csv" onChange={handleInputChange} className="hidden" />
                  </label>
                </div>
              </div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-f1 mb-3" />
                <p className="text-sm font-bold text-white mb-1">Drop your file here</p>
                <p className="text-xs text-[#A1A1AA] mb-4">or click to browse (.json or .csv)</p>
                <label className="inline-flex items-center space-x-1 bg-f1 hover:bg-f1-hover text-white text-xs font-bold px-4 py-2.5 transition-all cursor-pointer rounded-sm">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select File</span>
                  <input ref={fileInputRef} type="file" accept=".json,.csv" onChange={handleInputChange} className="hidden" />
                </label>
              </>
            )}
          </div>
        </div>

        {showPreview && parsedRecords.length > 0 && (
          <div className="border border-white/5 mb-8" style={{ backgroundColor: "#111111" }}>
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-f1" />
                <span className="text-xs font-bold text-white">Preview — {parsedRecords.length} records</span>
              </div>
              <button
                onClick={() => setShowPreview(false)}
                className="text-[10px] text-[#A1A1AA] hover:text-white uppercase tracking-wider"
              >
                Hide
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5" style={{ backgroundColor: "#000000" }}>
                    <th className="text-left px-3 py-2 text-[10px] text-[#A1A1AA] uppercase tracking-widest font-bold">#</th>
                    {previewFields.map(f => (
                      <th key={f} className="text-left px-3 py-2 text-[10px] text-[#A1A1AA] uppercase tracking-widest font-bold">{f}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRecords.map((rec, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                      <td className="px-3 py-2 text-[#A1A1AA]">{i + 1}</td>
                      {previewFields.map(f => (
                        <td key={f} className="px-3 py-2 text-white truncate max-w-[160px]">{String(rec[f] ?? "")}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRecords.length > 5 && (
              <div className="px-4 py-2 text-[10px] text-[#A1A1AA] text-center border-t border-white/5">
                ... and {parsedRecords.length - 5} more records
              </div>
            )}
          </div>
        )}

        {logs.length > 0 && (
          <div className="border border-white/10 mb-8 flex flex-col h-[300px]" style={{ backgroundColor: "#000000" }}>
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between" style={{ backgroundColor: "#111111" }}>
              <div className="flex items-center space-x-2">
                <Code className="w-4 h-4 text-f1" />
                <span className="text-xs font-bold text-gray-300">Import Log</span>
              </div>
              {importResult && (
                <div className="flex items-center space-x-3">
                  <span className="text-[10px] text-green-400 font-bold">{importResult.success} imported</span>
                  {importResult.errors > 0 && <span className="text-[10px] text-f1 font-bold">{importResult.errors} errors</span>}
                </div>
              )}
            </div>
            <div className="flex-grow p-4 overflow-y-auto font-mono text-xs text-[#A1A1AA] space-y-1 select-text" style={{ backgroundColor: "#050508" }}>
              {logs.map((log, index) => (
                <div key={index} className="leading-relaxed hover:bg-white/5 py-0.5 px-1 transition-colors">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {parsedRecords.length > 0 && (
              <button
                onClick={handleImport}
                disabled={importing}
                className="inline-flex items-center space-x-1.5 bg-f1 hover:bg-f1-hover text-white text-xs font-bold py-3 px-6 transition-all disabled:opacity-40 cursor-pointer rounded-sm"
              >
                {importing ? (
                  <Loader className="w-4 h-4 " />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{importing ? "Importing..." : `Import ${parsedRecords.length} Records`}</span>
              </button>
            )}

            {importResult && importResult.errors === 0 && importResult.success > 0 && (
              <span className="inline-flex items-center space-x-1 text-xs text-green-400 font-bold">
                <CheckCircle className="w-4 h-4" />
                <span>Import complete</span>
              </span>
            )}
            {importResult && importResult.errors > 0 && (
              <span className="inline-flex items-center space-x-1 text-xs text-f1 font-bold">
                <AlertTriangle className="w-4 h-4" />
                <span>{importResult.errors} errors</span>
              </span>
            )}
          </div>

          <div className="text-[10px] text-[#A1A1AA]">
            <Download className="w-3 h-3 inline mr-1" />
            Download <button onClick={() => downloadTemplate("json")} className="underline hover:text-white">JSON</button> or <button onClick={() => downloadTemplate("csv")} className="underline hover:text-white">CSV</button> template
          </div>
        </div>

      </div>
    </div>
  );
}
