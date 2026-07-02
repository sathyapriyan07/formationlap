import { useEffect, useState, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { db } from "../lib/db";
import { Driver, Constructor, Circuit, Race, HeroBanner, PracticeResult, RaceResult, SprintResult, QualifyingResult, PitStop } from "../types";
import ImageUpload from "../components/ImageUpload";
import SearchableSelect from "../components/SearchableSelect";
import { ArrowLeft, Plus, Edit2, Trash2, Save, X, RefreshCw, Layers, MapPin, Award, Calendar, Database, Flame, Search, ChevronDown, Zap, Flag, Wrench } from "lucide-react";

type ActiveTable = "drivers" | "constructors" | "circuits" | "races" | "banners" | "practices" | "results" | "sprint_results" | "qualifying" | "pitstops";

export default function AdminCRUD() {
  const [activeTable, setActiveTable] = useState<ActiveTable>("drivers");
  const [loading, setLoading] = useState(false);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [constructors, setConstructors] = useState<Constructor[]>([]);
  const [circuits, setCircuits] = useState<Circuit[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [practices, setPractices] = useState<PracticeResult[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [qualifyingResults, setQualifyingResults] = useState<QualifyingResult[]>([]);
  const [pitstops, setPitstops] = useState<PitStop[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [formDriver, setFormDriver] = useState<Partial<Driver>>({});
  const [formConstructor, setFormConstructor] = useState<Partial<Constructor>>({});
  const [formCircuit, setFormCircuit] = useState<Partial<Circuit>>({});
  const [formRace, setFormRace] = useState<Partial<Race>>({});
  const [formBanner, setFormBanner] = useState<Partial<HeroBanner>>({});
  const [formPractice, setFormPractice] = useState<Partial<PracticeResult>>({});
  const [formResult, setFormResult] = useState<Partial<RaceResult>>({});
  const [formSprint, setFormSprint] = useState<Partial<SprintResult>>({});
  const [formQualifying, setFormQualifying] = useState<Partial<QualifyingResult>>({});
  const [formPitstop, setFormPitstop] = useState<Partial<PitStop>>({});
  const [tableSearch, setTableSearch] = useState("");

  // Race results manager state
  const [managerRaceId, setManagerRaceId] = useState<string | null>(null);
  const [managerRace, setManagerRace] = useState<Race | null>(null);
  const [managerTab, setManagerTab] = useState<"results" | "sprint_results" | "qualifying" | "pitstops" | "practices">("results");
  const [managerResults, setManagerResults] = useState<RaceResult[]>([]);
  const [managerSprints, setManagerSprints] = useState<SprintResult[]>([]);
  const [managerQualifying, setManagerQualifying] = useState<QualifyingResult[]>([]);
  const [managerPitstops, setManagerPitstops] = useState<PitStop[]>([]);
  const [managerPractices, setManagerPractices] = useState<PracticeResult[]>([]);
  const [managerEditingId, setManagerEditingId] = useState<string | null>(null);
  const [managerCreating, setManagerCreating] = useState(false);
  const [managerFormResult, setManagerFormResult] = useState<Partial<RaceResult>>({});
  const [managerFormSprint, setManagerFormSprint] = useState<Partial<SprintResult>>({});
  const [managerFormQualifying, setManagerFormQualifying] = useState<Partial<QualifyingResult>>({});
  const [managerFormPitstop, setManagerFormPitstop] = useState<Partial<PitStop>>({});
  const [managerFormPractice, setManagerFormPractice] = useState<Partial<PracticeResult>>({});

  const parseLapTime = (lap: string): number | null => {
    const match = lap.match(/^(\d+):(\d+)\.(\d+)$/);
    if (!match) return null;
    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    const millis = parseInt(match[3].padEnd(3, "0"), 10);
    return minutes * 60000 + seconds * 1000 + millis;
  };

  const formatLapTime = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const millis = ms % 1000;
    return `${minutes}:${secs.toString().padStart(2, "0")}.${millis.toString().padStart(3, "0")}`;
  };

  const autoCalculateGap = (
    position: number,
    bestLap: string,
    entries: PracticeResult[],
    editId?: string | null
  ): string => {
    if (!bestLap) return "";
    if (position === 1) return "-";
    const p1 = entries.find(
      (e) => e.position === 1 && e.bestLap && e.id !== editId
    );
    if (!p1 || !p1.bestLap) return "";
    const currentMs = parseLapTime(bestLap);
    const p1Ms = parseLapTime(p1.bestLap);
    if (currentMs === null || p1Ms === null) return "";
    const diff = currentMs - p1Ms;
    if (diff <= 0) return "";
    return "+" + formatLapTime(diff);
  };

  const loadManagerData = async (raceId: string) => {
    const [race, results, sprints, qualy, pits, pracs] = await Promise.all([
      db.getRace(raceId),
      db.getRaceResults(raceId),
      db.getRaceSprintResults(raceId),
      db.getRaceQualifying(raceId),
      db.getRacePitStops(raceId),
      db.getRacePracticeResults(raceId, "FP1").then(async (fp1) => {
        const [fp2, fp3] = await Promise.all([
          db.getRacePracticeResults(raceId, "FP2"),
          db.getRacePracticeResults(raceId, "FP3"),
        ]);
        return [...fp1, ...fp2, ...fp3];
      }),
    ]);
    if (race) setManagerRace(race);
    setManagerResults(results);
    setManagerSprints(sprints);
    setManagerQualifying(qualy);
    setManagerPitstops(pits);
    setManagerPractices(pracs);
  };

  const openRaceManager = async (raceId: string) => {
    setManagerRaceId(raceId);
    setManagerTab("results");
    setManagerEditingId(null);
    setManagerCreating(false);
    const [driverList, constructorList] = await Promise.all([
      db.getDrivers(),
      db.getConstructors(),
    ]);
    setDrivers(driverList);
    setConstructors(constructorList);
    await loadManagerData(raceId);
  };

  const closeRaceManager = () => {
    setManagerRaceId(null);
    setManagerRace(null);
    setManagerEditingId(null);
    setManagerCreating(false);
    loadCurrentTableData();
  };

  const loadCurrentTableData = async () => {
    try {
      setLoading(true);
      if (activeTable === "drivers") {
        const list = await db.getDrivers();
        setDrivers(list);
      } else if (activeTable === "constructors") {
        const list = await db.getConstructors();
        setConstructors(list);
      } else if (activeTable === "circuits") {
        const list = await db.getCircuits();
        setCircuits(list);
      } else if (activeTable === "races") {
        const list = await db.getRaces();
        setRaces(list);
      } else if (activeTable === "banners") {
        const list = await db.getHeroBanners();
        setBanners(list);
      } else if (activeTable === "practices") {
        const [list, driverList, constructorList] = await Promise.all([
          db.getPracticeResults(),
          db.getDrivers(),
          db.getConstructors(),
        ]);
        setPractices(list);
        setDrivers(driverList);
        setConstructors(constructorList);
      } else if (activeTable === "results") {
        const list = await db.getResults();
        setResults(list);
      } else if (activeTable === "sprint_results") {
        const list = await db.getSprintResults();
        setSprintResults(list);
      } else if (activeTable === "qualifying") {
        const list = await db.getQualifyingResults();
        setQualifyingResults(list);
      } else if (activeTable === "pitstops") {
        const list = await db.getPitStops();
        setPitstops(list);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    db.getDrivers().then(setDrivers);
    db.getConstructors().then(setConstructors);
  }, []);

  useEffect(() => {
    loadCurrentTableData();
    setEditingId(null);
    setIsCreatingNew(false);
    setTableSearch("");
  }, [activeTable]);

  const triggerFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3000);
  };

  function getRaceCardsForResults() {
    const resultCounts = new Map<string, number>();
    const sprintCounts = new Map<string, number>();
    const qualifyingCounts = new Map<string, number>();
    const pitstopCounts = new Map<string, number>();
    const practiceCounts = new Map<string, number>();

    for (const item of results) resultCounts.set(item.raceId, (resultCounts.get(item.raceId) || 0) + 1);
    for (const item of sprintResults) sprintCounts.set(item.raceId, (sprintCounts.get(item.raceId) || 0) + 1);
    for (const item of qualifyingResults) qualifyingCounts.set(item.raceId, (qualifyingCounts.get(item.raceId) || 0) + 1);
    for (const item of pitstops) pitstopCounts.set(item.raceId, (pitstopCounts.get(item.raceId) || 0) + 1);
    for (const item of practices) practiceCounts.set(item.raceId, (practiceCounts.get(item.raceId) || 0) + 1);

    const raceMap = new Map<string, Race>();
    for (const race of races) raceMap.set(race.id, race);

    const raceIds = new Set<string>([
      ...races.map((race) => race.id),
      ...results.map((item) => item.raceId),
      ...sprintResults.map((item) => item.raceId),
      ...qualifyingResults.map((item) => item.raceId),
      ...pitstops.map((item) => item.raceId),
      ...practices.map((item) => item.raceId),
    ]);

    return Array.from(raceIds)
      .map((raceId) => {
        const race = raceMap.get(raceId);
        const relatedResults = results.filter((item) => item.raceId === raceId).sort((a, b) => a.position - b.position);
        const relatedSprints = sprintResults.filter((item) => item.raceId === raceId);
        const relatedQualifying = qualifyingResults.filter((item) => item.raceId === raceId);
        const relatedPitstops = pitstops.filter((item) => item.raceId === raceId);
        const relatedPractices = practices.filter((item) => item.raceId === raceId);

        const topFinishers = relatedResults
          .filter((item) => item.position > 0 && item.position <= 3)
          .slice(0, 3)
          .map((item) => `${item.position}. ${item.driverId}`);

        return {
          raceId,
          race,
          entryCount: resultCounts.get(raceId) || relatedResults.length,
          sprintCount: sprintCounts.get(raceId) || relatedSprints.length,
          qualifyingCount: qualifyingCounts.get(raceId) || relatedQualifying.length,
          pitstopCount: pitstopCounts.get(raceId) || relatedPitstops.length,
          practiceCount: practiceCounts.get(raceId) || relatedPractices.length,
          topFinishers,
        };
      })
      .sort((a, b) => {
        const seasonDiff = (b.race?.season || 0) - (a.race?.season || 0);
        if (seasonDiff !== 0) return seasonDiff;
        const roundDiff = (b.race?.round || 0) - (a.race?.round || 0);
        if (roundDiff !== 0) return roundDiff;
        return a.raceId.localeCompare(b.raceId);
      })
      .filter((card) => {
        if (!tableSearch) return true;
        const q = tableSearch.toLowerCase();
        return (
          card.raceId.toLowerCase().includes(q) ||
          (card.race?.name?.toLowerCase() || "").includes(q) ||
          String(card.race?.season || "").includes(q) ||
          String(card.race?.round || "").includes(q)
        );
      });
  }

  const raceCards = activeTable === "results" ? getRaceCardsForResults() : [];

  const handleDelete = async (id: string) => {
    if (confirm(`Are you sure you want to delete record ${id}? This is irreversible.`)) {
      try {
        if (activeTable === "drivers") {
          await db.deleteDriver(id);
        } else if (activeTable === "constructors") {
          await db.deleteConstructor(id);
        } else if (activeTable === "circuits") {
          await db.deleteCircuit(id);
        } else if (activeTable === "races") {
          await db.deleteRace(id);
        } else if (activeTable === "banners") {
          await db.deleteHeroBanner(id);
        } else if (activeTable === "practices") {
          await db.deletePracticeResult(id);
        } else if (activeTable === "results") {
          await db.deleteResult(id);
        } else if (activeTable === "sprint_results") {
          await db.deleteSprintResult(id);
        } else if (activeTable === "qualifying") {
          await db.deleteQualifyingResult(id);
        } else if (activeTable === "pitstops") {
          await db.deletePitStop(id);
        }
        triggerFeedback(`Record ${id} purged successfully.`);
        loadCurrentTableData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const formRef = useRef<HTMLDivElement>(null);

  const scrollToForm = () => {
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const startEditing = (row: any) => {
    setEditingId(row.id);
    setIsCreatingNew(false);
    if (activeTable === "drivers") {
      setFormDriver({ ...row });
    } else if (activeTable === "constructors") {
      setFormConstructor({ ...row });
    } else if (activeTable === "circuits") {
      setFormCircuit({ ...row });
    } else if (activeTable === "races") {
      setFormRace({ ...row });
    } else if (activeTable === "banners") {
      setFormBanner({ ...row });
    } else if (activeTable === "practices") {
      setFormPractice({ ...row });
    } else if (activeTable === "results") {
      setFormResult({ ...row });
    } else if (activeTable === "sprint_results") {
      setFormSprint({ ...row });
    } else if (activeTable === "qualifying") {
      setFormQualifying({ ...row });
    } else if (activeTable === "pitstops") {
      setFormPitstop({ ...row });
    }
    scrollToForm();
  };

  const startCreating = () => {
    setIsCreatingNew(true);
    setEditingId(null);
    scrollToForm();
    if (activeTable === "drivers") {
      setFormDriver({
        id: "driver_" + Date.now().toString().substring(7),
        givenName: "",
        familyName: "",
        code: "",
        permanentNumber: "0",
        nationality: "Country",
        nationalityImageUrl: "",
        dateOfBirth: "1995-01-01",
        biography: "",
        imageUrl: "",
        imageUrlOdd: "",
        imageUrlEven: "",
        poleImageUrl: "",
        numberLogoUrl: "",
        featured: false,
        wins: 0,
        podiums: 0,
        poles: 0,
        championships: 0,
        points: 0
      });
    } else if (activeTable === "constructors") {
      setFormConstructor({
        id: "team_" + Date.now().toString().substring(7),
        name: "",
        nationality: "",
        nationalityImageUrl: "",
        biography: "",
        imageUrl: "",
        logoUrl: "",
        bannerUrl: "",
        colorCode: "#E10600",
        featured: false,
        wins: 0,
        championships: 0,
        points: 0
      });
    } else if (activeTable === "circuits") {
      setFormCircuit({
        id: "circuit_" + Date.now().toString().substring(7),
        name: "",
        locality: "",
        country: "",
        lengthKm: 5,
        turns: 12,
        lapRecordTime: "1:30.000",
        lapRecordHolder: "Holder",
        lapRecordYear: "2026",
        imageUrl: "",
        heroImageUrl: "",
        biography: "",
        featured: false
      });
    } else if (activeTable === "races") {
      setFormRace({
        id: "race_" + Date.now().toString().substring(7),
        season: 2026,
        round: 1,
        name: "",
        circuitId: "monaco",
        date: "2026-03-01",
        time: "15:00:00Z",
        schedule: {
          qualifying: "2026-02-28T15:00:00Z",
          race: "2026-03-01T15:00:00Z"
        },
        featured: false,
        status: "upcoming"
      });
    } else if (activeTable === "banners") {
      setFormBanner({
        id: "banner_" + Date.now().toString().substring(7),
        title: "New Banner",
        subtitle: "Subtitle text",
        imageUrl: "",
        linkUrl: "",
        isActive: true
      });
    } else if (activeTable === "practices") {
      setFormPractice({
        id: "prac_" + Date.now().toString().substring(7),
        raceId: "",
        session: "FP1",
        driverId: "",
        constructorId: "",
        position: 1,
        bestLap: "1:15.000",
        gap: "-",
        laps: 20
      });
    } else if (activeTable === "results") {
      setFormResult({
        id: "res_" + Date.now().toString().substring(7),
        raceId: "",
        driverId: "",
        constructorId: "",
        grid: 1,
        position: 1,
        positionText: "1",
        points: 0,
        status: "Finished",
        fastestLapRank: undefined,
        fastestLapTime: undefined,
        fastestLapSpeed: undefined
      });
    } else if (activeTable === "sprint_results") {
      setFormSprint({
        id: "spr_" + Date.now().toString().substring(7),
        raceId: "",
        driverId: "",
        constructorId: "",
        grid: 1,
        position: 1,
        positionText: "1",
        points: 0,
        status: "Finished"
      });
    } else if (activeTable === "qualifying") {
      setFormQualifying({
        id: "qual_" + Date.now().toString().substring(7),
        raceId: "",
        driverId: "",
        constructorId: "",
        position: 1,
        q1: "",
        q2: "",
        q3: ""
      });
    } else if (activeTable === "pitstops") {
      setFormPitstop({
        id: "pit_" + Date.now().toString().substring(7),
        raceId: "",
        driverId: "",
        lap: 1,
        stop: 1,
        time: "",
        duration: ""
      });
    }
  };

  const handleSave = async () => {
    try {
      if (activeTable === "drivers") {
        if (!formDriver.id || !formDriver.familyName) {
          alert("Key parameters (ID, Family Name) are required.");
          return;
        }
        await db.saveDriver(formDriver as Driver);
      } else if (activeTable === "constructors") {
        if (!formConstructor.id || !formConstructor.name) {
          alert("Key parameters (ID, Name) are required.");
          return;
        }
        await db.saveConstructor(formConstructor as Constructor);
      } else if (activeTable === "circuits") {
        if (!formCircuit.id || !formCircuit.name) {
          alert("Key parameters (ID, Name) are required.");
          return;
        }
        await db.saveCircuit(formCircuit as Circuit);
      } else if (activeTable === "races") {
        if (!formRace.id || !formRace.name) {
          alert("Key parameters (ID, Name) are required.");
          return;
        }
        await db.saveRace(formRace as Race);
      } else if (activeTable === "banners") {
        if (!formBanner.id || !formBanner.title) {
          alert("Key parameters (ID, Title) are required.");
          return;
        }
        await db.saveHeroBanner(formBanner as HeroBanner);
      } else if (activeTable === "practices") {
        if (!formPractice.id || !formPractice.raceId || !formPractice.driverId) {
          alert("Key parameters (ID, Race ID, Driver ID) are required.");
          return;
        }
        await db.savePracticeResult(formPractice as PracticeResult);
      } else if (activeTable === "results") {
        if (!formResult.id || !formResult.raceId || !formResult.driverId) {
          alert("Key parameters (ID, Race ID, Driver ID) are required.");
          return;
        }
        await db.saveResult(formResult as RaceResult);
      } else if (activeTable === "sprint_results") {
        if (!formSprint.id || !formSprint.raceId || !formSprint.driverId) {
          alert("Key parameters (ID, Race ID, Driver ID) are required.");
          return;
        }
        await db.saveSprintResult(formSprint as SprintResult);
      } else if (activeTable === "qualifying") {
        if (!formQualifying.id || !formQualifying.raceId || !formQualifying.driverId) {
          alert("Key parameters (ID, Race ID, Driver ID) are required.");
          return;
        }
        await db.saveQualifyingResult(formQualifying as QualifyingResult);
      } else if (activeTable === "pitstops") {
        if (!formPitstop.id || !formPitstop.raceId || !formPitstop.driverId) {
          alert("Key parameters (ID, Race ID, Driver ID) are required.");
          return;
        }
        await db.savePitStop(formPitstop as PitStop);
      }

      triggerFeedback("Records saved and synchronized successfully.");
      setEditingId(null);
      setIsCreatingNew(false);
      loadCurrentTableData();
    } catch (err) {
      console.error(err);
      alert("Failed to synchronize inputs with schema.");
    }
  };

  return (
    <div id="admin-crud-view" className="min-h-screen text-white pt-24 pb-20" style={{ backgroundColor: "#000000" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <Link to="/admin" className="inline-flex items-center space-x-2 text-xs text-[#A1A1AA] hover:text-white mb-6 uppercase tracking-wider group font-semibold">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Admin Hub</span>
        </Link>

        <div className="border border-white/5 mb-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6" style={{ backgroundColor: "#111111", padding: "1.5rem" }}>
          <div>
            <h1 className="font-display font-black text-2xl text-white uppercase tracking-tight">
              Manual Records Editor
            </h1>
            <p className="text-[#A1A1AA] text-xs mt-2 tracking-wide font-light max-w-sm">
              Append, delete, or refine row entries across Drivers, Constructors Teams, circuits, and Grand Prix schedules.
            </p>
          </div>

          <button
            onClick={startCreating}
            className="flex items-center justify-center space-x-1.5 bg-f1 hover:bg-f1-hover text-white text-xs font-extrabold px-5 py-3 rounded-sm cursor-pointer shrink-0 self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Record</span>
          </button>
        </div>

        {feedback && (
          <div className="p-4 border border-f1/20 text-f1 text-center font-mono text-xs mb-8" style={{ backgroundColor: "rgba(232, 0, 45, 0.15)" }}>
            {feedback}
          </div>
        )}

        {!managerRaceId && (
        <TableSelector activeTable={activeTable} setActiveTable={setActiveTable} />
        )}

        {!managerRaceId && (isCreatingNew || editingId) && (
          <div ref={formRef} className="p-6 border border-f1/20 mb-8" style={{ backgroundColor: "#111111" }}>
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <h3 className="font-display font-extrabold text-sm text-white uppercase flex items-center space-x-2">
                <Save className="w-4 h-4 text-f1" />
                <span>{isCreatingNew ? `Add New ${activeTable.slice(0, -1)} Record` : `Edit Record ID: ${editingId}`}</span>
              </h3>

              <button
                onClick={() => {
                  setEditingId(null);
                  setIsCreatingNew(false);
                }}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans text-xs">
              
              {activeTable === "drivers" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver ID (e.g. hamilton)</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formDriver.id || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Given Name</span>
                    <input
                      type="text"
                      value={formDriver.givenName || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, givenName: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Family Name</span>
                    <input
                      type="text"
                      value={formDriver.familyName || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, familyName: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Abbreviation Code (e.g. HAM)</span>
                    <input
                      type="text"
                      value={formDriver.code || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, code: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Permanent Number</span>
                    <input
                      type="text"
                      value={formDriver.permanentNumber || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, permanentNumber: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Points score</span>
                    <input
                      type="number"
                      value={formDriver.points || 0}
                      onChange={(e) => setFormDriver({ ...formDriver, points: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Athlete Biography Statement</span>
                    <textarea
                      value={formDriver.biography || ""}
                      onChange={(e) => setFormDriver({ ...formDriver, biography: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono h-20 rounded-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.nationalityImageUrl || ""}
                      entity="nationalities"
                      id={formDriver.id || "new"}
                      label="Nationality Flag Image"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, nationalityImageUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.imageUrl || ""}
                      entity="drivers"
                      id={formDriver.id || "new"}
                      label="Driver Image"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, imageUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.imageUrlOdd || ""}
                      entity="driver-odd"
                      id={formDriver.id || "new"}
                      label="Odd Grid Position Image"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, imageUrlOdd: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.imageUrlEven || ""}
                      entity="driver-even"
                      id={formDriver.id || "new"}
                      label="Table Row Image (displayed on shared/1-2 table cards)"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, imageUrlEven: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.poleImageUrl || ""}
                      entity="driver-pole-images"
                      id={formDriver.id || "new"}
                      label="Pole Position Image"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, poleImageUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.numberLogoUrl || ""}
                      entity="driver-number-logos"
                      id={formDriver.id || "new"}
                      label="Driver Number Logo"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, numberLogoUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formDriver.bannerUrl || ""}
                      entity="driver-banners"
                      id={formDriver.id || "new"}
                      label="Hero Banner Image"
                      onUrlChange={(url) => setFormDriver({ ...formDriver, bannerUrl: url })}
                    />
                  </div>
                </>
              )}

              {activeTable === "constructors" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Team Brand ID (e.g. ferrari)</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formConstructor.id || ""}
                      onChange={(e) => setFormConstructor({ ...formConstructor, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Brand/Name</span>
                    <input
                      type="text"
                      value={formConstructor.name || ""}
                      onChange={(e) => setFormConstructor({ ...formConstructor, name: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Nationality Origins</span>
                    <input
                      type="text"
                      value={formConstructor.nationality || ""}
                      onChange={(e) => setFormConstructor({ ...formConstructor, nationality: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formConstructor.nationalityImageUrl || ""}
                      entity="nationalities"
                      id={formConstructor.id || "new"}
                      label="Nationality Flag Image"
                      onUrlChange={(url) => setFormConstructor({ ...formConstructor, nationalityImageUrl: url })}
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Points aggregate</span>
                    <input
                      type="number"
                      value={formConstructor.points || 0}
                      onChange={(e) => setFormConstructor({ ...formConstructor, points: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">HEX Color indicator (e.g. #FF8000)</span>
                    <input
                      type="text"
                      value={formConstructor.colorCode || ""}
                      onChange={(e) => setFormConstructor({ ...formConstructor, colorCode: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formConstructor.imageUrl || ""}
                      entity="constructors"
                      id={formConstructor.id || "new"}
                      label="Team Image"
                      onUrlChange={(url) => setFormConstructor({ ...formConstructor, imageUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formConstructor.logoUrl || ""}
                      entity="team-logos"
                      id={formConstructor.id || "new"}
                      label="Team Logo"
                      onUrlChange={(url) => setFormConstructor({ ...formConstructor, logoUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formConstructor.bannerUrl || ""}
                      entity="constructor-banners"
                      id={formConstructor.id || "new"}
                      label="Hero Banner Image"
                      onUrlChange={(url) => setFormConstructor({ ...formConstructor, bannerUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Factory narrative history</span>
                    <textarea
                      value={formConstructor.biography || ""}
                      onChange={(e) => setFormConstructor({ ...formConstructor, biography: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono h-20 rounded-sm"
                    />
                  </div>
                </>
              )}

              {activeTable === "circuits" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Track layout ID (e.g. monaco)</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formCircuit.id || ""}
                      onChange={(e) => setFormCircuit({ ...formCircuit, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Name</span>
                    <input
                      type="text"
                      value={formCircuit.name || ""}
                      onChange={(e) => setFormCircuit({ ...formCircuit, name: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Locality city</span>
                    <input
                      type="text"
                      value={formCircuit.locality || ""}
                      onChange={(e) => setFormCircuit({ ...formCircuit, locality: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Country map</span>
                    <input
                      type="text"
                      value={formCircuit.country || ""}
                      onChange={(e) => setFormCircuit({ ...formCircuit, country: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Length dimension (KM)</span>
                    <input
                      type="number"
                      step="0.001"
                      value={formCircuit.lengthKm || 0}
                      onChange={(e) => setFormCircuit({ ...formCircuit, lengthKm: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Bends Corners count</span>
                    <input
                      type="number"
                      value={formCircuit.turns || 0}
                      onChange={(e) => setFormCircuit({ ...formCircuit, turns: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formCircuit.imageUrl || ""}
                      entity="circuits"
                      id={formCircuit.id || "new"}
                      label="Circuit Image"
                      onUrlChange={(url) => setFormCircuit({ ...formCircuit, imageUrl: url })}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formCircuit.heroImageUrl || ""}
                      entity="circuits"
                      id={formCircuit.id || "new"}
                      label="Hero Banner Image"
                      onUrlChange={(url) => setFormCircuit({ ...formCircuit, heroImageUrl: url })}
                    />
                  </div>
                </>
              )}

              {activeTable === "banners" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Banner ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formBanner.id || ""}
                      onChange={(e) => setFormBanner({ ...formBanner, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Title</span>
                    <input
                      type="text"
                      value={formBanner.title || ""}
                      onChange={(e) => setFormBanner({ ...formBanner, title: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Subtitle</span>
                    <input
                      type="text"
                      value={formBanner.subtitle || ""}
                      onChange={(e) => setFormBanner({ ...formBanner, subtitle: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Link URL</span>
                    <input
                      type="text"
                      value={formBanner.linkUrl || ""}
                      onChange={(e) => setFormBanner({ ...formBanner, linkUrl: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Active</span>
                    <select
                      value={formBanner.isActive ? "true" : "false"}
                      onChange={(e) => setFormBanner({ ...formBanner, isActive: e.target.value === "true" })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <ImageUpload
                      currentUrl={formBanner.imageUrl || ""}
                      entity="banners"
                      id={formBanner.id || "new"}
                      label="Banner Image"
                      onUrlChange={(url) => setFormBanner({ ...formBanner, imageUrl: url })}
                    />
                  </div>
                </>
              )}

              {activeTable === "races" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race round ID (e.g. 2026_01)</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formRace.id || ""}
                      onChange={(e) => setFormRace({ ...formRace, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Name</span>
                    <input
                      type="text"
                      value={formRace.name || ""}
                      onChange={(e) => setFormRace({ ...formRace, name: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Circuit Host ID</span>
                    <input
                      type="text"
                      value={formRace.circuitId || ""}
                      onChange={(e) => setFormRace({ ...formRace, circuitId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Championship Season Year</span>
                    <input
                      type="number"
                      value={formRace.season || 2026}
                      onChange={(e) => setFormRace({ ...formRace, season: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Round number</span>
                    <input
                      type="number"
                      value={formRace.round || 1}
                      onChange={(e) => setFormRace({ ...formRace, round: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Status (completed/upcoming)</span>
                    <select
                      value={formRace.status || "upcoming"}
                      onChange={(e) => setFormRace({ ...formRace, status: e.target.value as any })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </>
              )}

              {activeTable === "practices" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Practice Result ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formPractice.id || ""}
                      onChange={(e) => setFormPractice({ ...formPractice, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race ID (e.g. 2026_01)</span>
                    <input
                      type="text"
                      value={formPractice.raceId || ""}
                      onChange={(e) => setFormPractice({ ...formPractice, raceId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Session</span>
                    <select
                      value={formPractice.session || "FP1"}
                      onChange={(e) => setFormPractice({ ...formPractice, session: e.target.value as any })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    >
                      <option value="FP1">FP1</option>
                      <option value="FP2">FP2</option>
                      <option value="FP3">FP3</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver</span>
                    <SearchableSelect
                      value={formPractice.driverId || ""}
                      onChange={(v) => setFormPractice({ ...formPractice, driverId: v })}
                      options={drivers.map((d) => ({ value: d.id, label: `${d.code || d.familyName} — ${d.givenName} ${d.familyName}` }))}
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Constructor</span>
                    <SearchableSelect
                      value={formPractice.constructorId || ""}
                      onChange={(v) => setFormPractice({ ...formPractice, constructorId: v })}
                      options={constructors.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Position</span>
                    <input
                      type="number"
                      value={formPractice.position || 1}
                       onChange={(e) => {
                         const pos = Number(e.target.value);
                         const gap = autoCalculateGap(pos, formPractice.bestLap || "", practices, formPractice.id);
                         setFormPractice({ ...formPractice, position: pos, gap });
                       }}
                       className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                     />
                   </div>
                   <div>
                     <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Best Lap Time</span>
                     <input
                       type="text"
                       value={formPractice.bestLap || ""}
                       onChange={(e) => {
                         const lap = e.target.value;
                         const gap = autoCalculateGap(formPractice.position || 1, lap, practices, formPractice.id);
                         setFormPractice({ ...formPractice, bestLap: lap, gap });
                       }}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Gap to Leader</span>
                    <input
                      type="text"
                      value={formPractice.gap || ""}
                      onChange={(e) => setFormPractice({ ...formPractice, gap: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Laps Completed</span>
                    <input
                      type="number"
                      value={formPractice.laps || 0}
                      onChange={(e) => setFormPractice({ ...formPractice, laps: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  </>
                )}

              {activeTable === "results" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Result ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formResult.id || ""}
                      onChange={(e) => setFormResult({ ...formResult, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race ID</span>
                    <input
                      type="text"
                      value={formResult.raceId || ""}
                      onChange={(e) => setFormResult({ ...formResult, raceId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver ID</span>
                    <input
                      type="text"
                      value={formResult.driverId || ""}
                      onChange={(e) => setFormResult({ ...formResult, driverId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Constructor ID</span>
                    <input
                      type="text"
                      value={formResult.constructorId || ""}
                      onChange={(e) => setFormResult({ ...formResult, constructorId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Grid Position</span>
                    <input
                      type="number"
                      value={formResult.grid || 0}
                      onChange={(e) => setFormResult({ ...formResult, grid: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Finish Position</span>
                    <input
                      type="number"
                      value={formResult.position || 0}
                      onChange={(e) => setFormResult({ ...formResult, position: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Position Text</span>
                    <input
                      type="text"
                      value={formResult.positionText || ""}
                      onChange={(e) => setFormResult({ ...formResult, positionText: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Points</span>
                    <input
                      type="number"
                      value={formResult.points || 0}
                      onChange={(e) => setFormResult({ ...formResult, points: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Time</span>
                    <input
                      type="text"
                      value={formResult.time || ""}
                      onChange={(e) => setFormResult({ ...formResult, time: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Status</span>
                    <input
                      type="text"
                      value={formResult.status || ""}
                      onChange={(e) => setFormResult({ ...formResult, status: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Fastest Lap Rank</span>
                    <input
                      type="number"
                      value={formResult.fastestLapRank ?? ""}
                      onChange={(e) => setFormResult({ ...formResult, fastestLapRank: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Fastest Lap Time</span>
                    <input
                      type="text"
                      value={formResult.fastestLapTime || ""}
                      onChange={(e) => setFormResult({ ...formResult, fastestLapTime: e.target.value || undefined })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Fastest Lap Speed</span>
                    <input
                      type="text"
                      value={formResult.fastestLapSpeed || ""}
                      onChange={(e) => setFormResult({ ...formResult, fastestLapSpeed: e.target.value || undefined })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                </>
              )}

              {activeTable === "sprint_results" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Sprint Result ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formSprint.id || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race ID</span>
                    <input
                      type="text"
                      value={formSprint.raceId || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, raceId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver ID</span>
                    <input
                      type="text"
                      value={formSprint.driverId || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, driverId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Constructor ID</span>
                    <input
                      type="text"
                      value={formSprint.constructorId || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, constructorId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Grid Position</span>
                    <input
                      type="number"
                      value={formSprint.grid || 0}
                      onChange={(e) => setFormSprint({ ...formSprint, grid: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Finish Position</span>
                    <input
                      type="number"
                      value={formSprint.position || 0}
                      onChange={(e) => setFormSprint({ ...formSprint, position: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Position Text</span>
                    <input
                      type="text"
                      value={formSprint.positionText || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, positionText: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Points</span>
                    <input
                      type="number"
                      value={formSprint.points || 0}
                      onChange={(e) => setFormSprint({ ...formSprint, points: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Status</span>
                    <input
                      type="text"
                      value={formSprint.status || ""}
                      onChange={(e) => setFormSprint({ ...formSprint, status: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                </>
              )}

              {activeTable === "qualifying" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Qualifying Result ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formQualifying.id || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race ID</span>
                    <input
                      type="text"
                      value={formQualifying.raceId || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, raceId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver ID</span>
                    <input
                      type="text"
                      value={formQualifying.driverId || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, driverId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Constructor ID</span>
                    <input
                      type="text"
                      value={formQualifying.constructorId || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, constructorId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Position</span>
                    <input
                      type="number"
                      value={formQualifying.position || 0}
                      onChange={(e) => setFormQualifying({ ...formQualifying, position: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Q1 Time</span>
                    <input
                      type="text"
                      value={formQualifying.q1 || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, q1: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Q2 Time</span>
                    <input
                      type="text"
                      value={formQualifying.q2 || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, q2: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Q3 Time</span>
                    <input
                      type="text"
                      value={formQualifying.q3 || ""}
                      onChange={(e) => setFormQualifying({ ...formQualifying, q3: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                </>
              )}

              {activeTable === "pitstops" && (
                <>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Pit Stop ID</span>
                    <input
                      type="text"
                      disabled={!!editingId}
                      value={formPitstop.id || ""}
                      onChange={(e) => setFormPitstop({ ...formPitstop, id: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Race ID</span>
                    <input
                      type="text"
                      value={formPitstop.raceId || ""}
                      onChange={(e) => setFormPitstop({ ...formPitstop, raceId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Driver ID</span>
                    <input
                      type="text"
                      value={formPitstop.driverId || ""}
                      onChange={(e) => setFormPitstop({ ...formPitstop, driverId: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Lap</span>
                    <input
                      type="number"
                      value={formPitstop.lap || 0}
                      onChange={(e) => setFormPitstop({ ...formPitstop, lap: Number(e.target.value) })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Stop Number</span>
                    <input
                      type="number"
                      value={formPitstop.stop || 1}
                      onChange={(e) => setFormPitstop({ ...formPitstop, stop: Number(e.target.value) })
                    }
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Time</span>
                    <input
                      type="text"
                      value={formPitstop.time || ""}
                      onChange={(e) => setFormPitstop({ ...formPitstop, time: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                  <div>
                    <span className="text-[#A1A1AA] block mb-1 font-mono uppercase tracking-widest text-[10px]">Duration</span>
                    <input
                      type="text"
                      value={formPitstop.duration || ""}
                      onChange={(e) => setFormPitstop({ ...formPitstop, duration: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 text-white p-3 font-mono rounded-sm"
                    />
                  </div>
                </>
              )}

              </div>

              <div className="mt-8 pt-4 border-t border-white/5 flex items-center justify-end space-x-3">
              <button
                onClick={() => {
                  setEditingId(null);
                  setIsCreatingNew(false);
                }}
                className="px-5 py-2.5 border border-white/10 text-[#A1A1AA] hover:text-white hover:bg-white/5 text-xs font-bold font-mono transition-colors cursor-pointer rounded-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-5 py-2.5 bg-f1 hover:bg-f1-hover text-white text-xs font-bold font-mono transition-colors cursor-pointer rounded-sm"
              >
                Save Record changes
              </button>
            </div>
          </div>
        )}

        {!managerRaceId && (
        <div className="border border-white/5 p-4 md:p-6" style={{ backgroundColor: "#111111" }}>
          <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5 flex-wrap">
            <h2 className="font-display font-bold text-lg text-white uppercase flex items-center gap-2">
              <Database className="w-5 h-5 text-f1" />
              <span>{activeTable === "results" ? "Race Cards" : "Table Row entries"} ({
                activeTable === "drivers" ? drivers.length
                : activeTable === "constructors" ? constructors.length
                : activeTable === "circuits" ? circuits.length
                : activeTable === "banners" ? banners.length
                : activeTable === "practices" ? practices.length
                : activeTable === "results" ? raceCards.length
                : activeTable === "sprint_results" ? sprintResults.length
                : activeTable === "qualifying" ? qualifyingResults.length
                : activeTable === "pitstops" ? pitstops.length
                : races.length
              })</span>
            </h2>
            {(activeTable === "drivers" || activeTable === "constructors" || activeTable === "practices" || activeTable === "results" || activeTable === "sprint_results" || activeTable === "qualifying" || activeTable === "pitstops") && (
              <input
                type="text"
                placeholder={activeTable === "results" ? "Search races..." : `Search ${activeTable}...`}
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="bg-black/40 border border-white/10 text-white text-xs font-mono px-3 py-2 rounded-sm w-64 focus:outline-none focus:border-f1/50"
              />
            )}
          </div>

          {loading ? (
            <div className="text-center py-20 flex flex-col items-center justify-center space-y-3">
              <RefreshCw className="w-8 h-8 text-f1 " />
              <p className="text-xs text-[#A1A1AA] tracking-widest">LOADING SCHEMA ENTRIES...</p>
            </div>
          ) : activeTable === "results" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {raceCards.map((card) => {
                const raceLabel = card.race
                  ? `${card.race.season} Round ${card.race.round}`
                  : card.raceId;
                return (
                  <button
                    key={card.raceId}
                    onClick={() => openRaceManager(card.raceId)}
                    className={`text-left border p-5 transition-all cursor-pointer rounded-sm ${
                      managerRaceId === card.raceId
                        ? "border-f1/40 bg-f1/10"
                        : "border-white/5 bg-black/20 hover:border-f1/20 hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
                          {raceLabel}
                        </p>
                        <h3 className="font-display font-extrabold text-lg text-white uppercase leading-tight mt-1">
                          {card.race?.name || card.raceId}
                        </h3>
                        <p className="text-[10px] text-[#A1A1AA] mt-1">
                          {card.race ? `${card.race.season} • ${card.race.status}` : "Unlinked race entries"}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-f1 font-black text-xl">{card.entryCount}</div>
                        <div className="text-[9px] uppercase tracking-widest text-[#A1A1AA]">results</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] uppercase tracking-widest text-[#A1A1AA]">
                      <div className="bg-white/[0.03] border border-white/5 px-3 py-2 rounded-sm">
                        <span className="block text-white text-xs font-bold">{card.sprintCount}</span>
                        Sprint
                      </div>
                      <div className="bg-white/[0.03] border border-white/5 px-3 py-2 rounded-sm">
                        <span className="block text-white text-xs font-bold">{card.qualifyingCount}</span>
                        Qualifying
                      </div>
                      <div className="bg-white/[0.03] border border-white/5 px-3 py-2 rounded-sm">
                        <span className="block text-white text-xs font-bold">{card.pitstopCount}</span>
                        Pit Stops
                      </div>
                      <div className="bg-white/[0.03] border border-white/5 px-3 py-2 rounded-sm">
                        <span className="block text-white text-xs font-bold">{card.practiceCount}</span>
                        Practices
                      </div>
                    </div>

                    {card.topFinishers.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <p className="text-[9px] uppercase tracking-widest text-[#A1A1AA] mb-2">Top Finishers</p>
                        <div className="space-y-1">
                          {card.topFinishers.map((finisher) => (
                            <div key={finisher} className="text-xs text-white font-medium">
                              {finisher}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-widest text-[#A1A1AA]">
                        Select race to edit entries
                      </span>
                      <span className="text-f1 text-xs font-bold">Open</span>
                    </div>
                  </button>
                );
              })}

              {raceCards.length === 0 && (
                <div className="col-span-full border border-white/5 bg-black/20 p-8 text-center text-[#A1A1AA] text-xs">
                  No race cards found.
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse font-medium">
                <thead>
                  <tr className="border-b border-white/5 text-[#A1A1AA] uppercase tracking-widest pb-3">
                    {activeTable !== "drivers" && activeTable !== "constructors" && <th className="py-3 px-2">Unique Id Key</th>}
                    {activeTable === "drivers" && (
                      <>
                        <th className="py-3 px-3">Name</th>
                        <th className="py-3 px-2 text-center w-20">Number</th>
                        <th className="py-3 px-3">Nationality</th>
                      </>
                    )}
                    {activeTable === "constructors" && (
                      <>
                        <th className="py-3 px-3">Brand Name</th>
                        <th className="py-3 px-3">Nationality</th>
                        <th className="py-3 px-2 text-center">Team Logo</th>
                      </>
                    )}
                    {activeTable === "circuits" && (
                      <>
                        <th className="py-3 px-3">Track Name</th>
                        <th className="py-3 px-3">Locality</th>
                        <th className="py-3 px-2 text-center">Length</th>
                        <th className="py-3 px-2 text-center">Turns</th>
                      </>
                    )}
                    {activeTable === "races" && (
                      <>
                        <th className="py-3 px-3">Grand Prix Round</th>
                        <th className="py-3 px-2 text-center w-20">Season</th>
                        <th className="py-3 px-2 text-center w-20">Round</th>
                        <th className="py-3 px-3 text-right">Status</th>
                      </>
                    )}
                    {activeTable === "practices" && (
                      <>
                        <th className="py-3 px-3">Race ID</th>
                        <th className="py-3 px-2 text-center w-20">Session</th>
                        <th className="py-3 px-3">Driver</th>
                        <th className="py-3 px-2 text-center">Pos</th>
                        <th className="py-3 px-3">Best Lap</th>
                        <th className="py-3 px-3">Gap</th>
                        <th className="py-3 px-2 text-center">Laps</th>
                      </>
                    )}
                    {activeTable === "results" && (
                      <>
                        <th className="py-3 px-3">Race ID</th>
                        <th className="py-3 px-3">Driver</th>
                        <th className="py-3 px-3">Constructor</th>
                        <th className="py-3 px-2 text-center">Grid</th>
                        <th className="py-3 px-2 text-center">Pos</th>
                        <th className="py-3 px-2 text-center">Pts</th>
                        <th className="py-3 px-3">Status</th>
                      </>
                    )}
                    {activeTable === "sprint_results" && (
                      <>
                        <th className="py-3 px-3">Race ID</th>
                        <th className="py-3 px-3">Driver</th>
                        <th className="py-3 px-3">Constructor</th>
                        <th className="py-3 px-2 text-center">Grid</th>
                        <th className="py-3 px-2 text-center">Pos</th>
                        <th className="py-3 px-2 text-center">Pts</th>
                        <th className="py-3 px-3">Status</th>
                      </>
                    )}
                    {activeTable === "qualifying" && (
                      <>
                        <th className="py-3 px-3">Race ID</th>
                        <th className="py-3 px-3">Driver</th>
                        <th className="py-3 px-3">Constructor</th>
                        <th className="py-3 px-2 text-center">Pos</th>
                        <th className="py-3 px-3">Q1</th>
                        <th className="py-3 px-3">Q2</th>
                        <th className="py-3 px-3">Q3</th>
                      </>
                    )}
                    {activeTable === "pitstops" && (
                      <>
                        <th className="py-3 px-3">Race ID</th>
                        <th className="py-3 px-3">Driver</th>
                        <th className="py-3 px-2 text-center">Lap</th>
                        <th className="py-3 px-2 text-center">Stop</th>
                        <th className="py-3 px-3">Time</th>
                        <th className="py-3 px-3">Duration</th>
                      </>
                    )}
                    <th className="py-3 px-4 text-right">Row Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03]">
                  {activeTable === "drivers" &&
                    drivers.filter((d) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return d.id.toLowerCase().includes(q) || d.givenName.toLowerCase().includes(q) || d.familyName.toLowerCase().includes(q) || d.code.toLowerCase().includes(q) || d.nationality.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-display font-semibold text-white">
                          {item.givenName} {item.familyName}
                        </td>
                        <td className="py-3.5 px-2 text-center">#{item.permanentNumber}</td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            {item.nationalityImageUrl && (
                              <img src={item.nationalityImageUrl} alt="" className="w-5 h-4 object-contain" />
                            )}
                            <span>{item.nationality}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Driver"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Driver"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "constructors" &&
                    constructors.filter((c) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.nationality.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-display font-semibold text-white uppercase">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            {item.nationalityImageUrl && (
                              <img src={item.nationalityImageUrl} alt="" className="w-5 h-4 object-contain" />
                            )}
                            <span>{item.nationality}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-2 text-center">
                          {item.logoUrl ? (
                            <img src={item.logoUrl} alt={`${item.name} logo`} className="inline-block h-6 w-auto object-contain" />
                          ) : (
                            <span className="inline-block w-4 h-4 rounded-full border border-white/10" style={{ backgroundColor: item.colorCode }} />
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Constructor"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Constructor"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "circuits" &&
                    circuits.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-2 font-mono text-f1 font-bold">{item.id}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-3">{item.locality}, {item.country}</td>
                        <td className="py-3.5 px-2 text-center">{item.lengthKm} KM</td>
                        <td className="py-3.5 px-2 text-center">{item.turns} bends</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Circuit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Circuit"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "banners" &&
                    banners.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-2 font-mono text-f1 font-bold">{item.id}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.title}</td>
                        <td className="py-3.5 px-3 text-[#A1A1AA] max-w-[200px] truncate">{item.subtitle}</td>
                        <td className="py-3.5 px-3 text-center">
                          <span className={`text-[10px] font-bold uppercase ${item.isActive ? "text-green-400" : "text-[#A1A1AA]"}`}>
                            {item.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Banner"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Banner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "races" &&
                    races.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-2 font-mono text-f1 font-bold">{item.id}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-2 text-center">{item.season}</td>
                        <td className="py-3.5 px-2 text-center">Round {item.round}</td>
                        <td className="py-3.5 px-3 text-right text-[#A1A1AA] uppercase tracking-wide text-[10px]">
                          {item.status}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => openRaceManager(item.id)}
                            className="p-1.5 border border-f1/30 hover:bg-f1/20 text-f1 hover:text-f1-hover transition-colors cursor-pointer rounded-sm"
                            aria-label="Manage Race Results"
                            title="Manage Results"
                          >
                            <Database className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Race"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Race"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "practices" &&
                    practices.filter((p) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return p.raceId.toLowerCase().includes(q) || p.driverId.toLowerCase().includes(q) || p.constructorId.toLowerCase().includes(q) || p.session.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-mono text-f1 font-bold">{item.raceId}</td>
                        <td className="py-3.5 px-2 text-center font-bold text-white">{item.session}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.driverId}</td>
                        <td className="py-3.5 px-2 text-center">{item.position}</td>
                        <td className="py-3.5 px-3 font-mono">{item.bestLap}</td>
                        <td className="py-3.5 px-3 font-mono text-[#A1A1AA]">{item.gap}</td>
                        <td className="py-3.5 px-2 text-center">{item.laps}</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Practice Result"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Practice Result"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "results" &&
                    results.filter((r) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return r.raceId.toLowerCase().includes(q) || r.driverId.toLowerCase().includes(q) || r.constructorId.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-mono text-f1 font-bold">{item.raceId}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.driverId}</td>
                        <td className="py-3.5 px-3">{item.constructorId}</td>
                        <td className="py-3.5 px-2 text-center">{item.grid}</td>
                        <td className="py-3.5 px-2 text-center">{item.position}</td>
                        <td className="py-3.5 px-2 text-center font-bold text-f1">{item.points}</td>
                        <td className="py-3.5 px-3">{item.status}</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Race Result"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Race Result"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "sprint_results" &&
                    sprintResults.filter((r) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return r.raceId.toLowerCase().includes(q) || r.driverId.toLowerCase().includes(q) || r.constructorId.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-mono text-f1 font-bold">{item.raceId}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.driverId}</td>
                        <td className="py-3.5 px-3">{item.constructorId}</td>
                        <td className="py-3.5 px-2 text-center">{item.grid}</td>
                        <td className="py-3.5 px-2 text-center">{item.position}</td>
                        <td className="py-3.5 px-2 text-center font-bold text-f1">{item.points}</td>
                        <td className="py-3.5 px-3">{item.status}</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Sprint Result"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Sprint Result"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "qualifying" &&
                    qualifyingResults.filter((q) => {
                      if (!tableSearch) return true;
                      const qry = tableSearch.toLowerCase();
                      return q.raceId.toLowerCase().includes(qry) || q.driverId.toLowerCase().includes(qry) || q.constructorId.toLowerCase().includes(qry);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-mono text-f1 font-bold">{item.raceId}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.driverId}</td>
                        <td className="py-3.5 px-3">{item.constructorId}</td>
                        <td className="py-3.5 px-2 text-center">{item.position}</td>
                        <td className="py-3.5 px-3 font-mono">{item.q1 || "-"}</td>
                        <td className="py-3.5 px-3 font-mono">{item.q2 || "-"}</td>
                        <td className="py-3.5 px-3 font-mono">{item.q3 || "-"}</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Qualifying Result"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Qualifying Result"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                  {activeTable === "pitstops" &&
                    pitstops.filter((p) => {
                      if (!tableSearch) return true;
                      const q = tableSearch.toLowerCase();
                      return p.raceId.toLowerCase().includes(q) || p.driverId.toLowerCase().includes(q);
                    }).map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-3 font-mono text-f1 font-bold">{item.raceId}</td>
                        <td className="py-3.5 px-3 font-display font-semibold text-white">{item.driverId}</td>
                        <td className="py-3.5 px-2 text-center">{item.lap}</td>
                        <td className="py-3.5 px-2 text-center">{item.stop}</td>
                        <td className="py-3.5 px-3 font-mono">{item.time}</td>
                        <td className="py-3.5 px-3 font-mono">{item.duration}</td>
                        <td className="py-3.5 px-4 text-right space-x-2 shrink-0">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                            aria-label="Edit Pit Stop"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm"
                            aria-label="Delete Pit Stop"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}

      {managerRaceId && managerRace && (
        <div className="border border-white/5" style={{ backgroundColor: "#111111" }}>
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <button
                onClick={closeRaceManager}
                className="p-1.5 border border-white/10 hover:border-f1/30 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm"
                title="Back to Races"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="font-display font-bold text-sm text-white uppercase flex items-center gap-2">
                  <Database className="w-4 h-4 text-f1" />
                  <span>{managerRace.name}</span>
                </h2>
                <p className="text-[10px] text-[#A1A1AA] font-mono">
                  {managerRace.id} &middot; Season {managerRace.season} &middot; Round {managerRace.round} &middot; {managerRace.status}
                </p>
              </div>
            </div>
            <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider">Results Manager</span>
          </div>

          {/* Sub-tabs */}
          <div className="flex border-b border-white/5">
            {([["results", "Race Results"], ["sprint_results", "Sprint"], ["qualifying", "Qualifying"], ["pitstops", "Pit Stops"], ["practices", "Practices"]] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => { setManagerTab(key); setManagerEditingId(null); setManagerCreating(false); }}
                className={`px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  managerTab === key ? "text-f1 border-b-2 border-f1 bg-f1/5" : "text-[#A1A1AA] hover:text-white hover:bg-white/5"
                }`}
              >
                {label} ({{
                  results: managerResults.length,
                  sprint_results: managerSprints.length,
                  qualifying: managerQualifying.length,
                  pitstops: managerPitstops.length,
                  practices: managerPractices.length,
                }[key]})
              </button>
            ))}
          </div>

          {/* Inline create button */}
          <div className="flex justify-end px-4 py-2 border-b border-white/5">
            <button
              onClick={() => {
                setManagerEditingId(null);
                setManagerCreating(true);
                const ts = Date.now().toString().substring(7);
                if (managerTab === "results") setManagerFormResult({ id: "res_" + ts, raceId: managerRaceId, driverId: "", constructorId: "", grid: 1, position: 1, positionText: "1", points: 0, status: "Finished" });
                else if (managerTab === "sprint_results") setManagerFormSprint({ id: "spr_" + ts, raceId: managerRaceId, driverId: "", constructorId: "", grid: 1, position: 1, positionText: "1", points: 0, status: "Finished" });
                else if (managerTab === "qualifying") setManagerFormQualifying({ id: "qual_" + ts, raceId: managerRaceId, driverId: "", constructorId: "", position: 1, q1: "", q2: "", q3: "" });
                else if (managerTab === "pitstops") setManagerFormPitstop({ id: "pit_" + ts, raceId: managerRaceId, driverId: "", lap: 1, stop: 1, time: "", duration: "" });
                else if (managerTab === "practices") setManagerFormPractice({ id: "prac_" + ts, raceId: managerRaceId, session: "FP1", driverId: "", constructorId: "", position: 1, bestLap: "1:15.000", gap: "-", laps: 20 });
              }}
              className="flex items-center gap-1 bg-f1 hover:bg-f1-hover text-white text-[10px] font-bold px-3 py-1.5 transition-colors cursor-pointer rounded-sm"
            >
              <Plus className="w-3 h-3" />
              <span>Add {managerTab.replace("_", " ")} Entry</span>
            </button>
          </div>

          {/* Manager edit form */}
          {(managerEditingId || managerCreating) && (
            <div className="p-4 border-b border-white/5 bg-black/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-white uppercase">
                  {managerCreating ? `New ${managerTab.replace("_", " ")}` : `Edit ${managerEditingId}`}
                </span>
                <button onClick={() => { setManagerEditingId(null); setManagerCreating(false); }} className="text-[#A1A1AA] hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
                {(managerTab === "results" || managerTab === "sprint_results") && (
                  <>
                    <div className="col-span-2">
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">ID</span>
                      <input type="text" disabled={!!managerEditingId} value={(managerTab === "results" ? managerFormResult : managerFormSprint).id || ""} onChange={(e) => {
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, id: e.target.value });
                        else setManagerFormSprint({ ...managerFormSprint, id: e.target.value });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Driver ID</span>
                      <input type="text" value={(managerTab === "results" ? managerFormResult : managerFormSprint).driverId || ""} onChange={(e) => {
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, driverId: e.target.value });
                        else setManagerFormSprint({ ...managerFormSprint, driverId: e.target.value });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Constructor ID</span>
                      <input type="text" value={(managerTab === "results" ? managerFormResult : managerFormSprint).constructorId || ""} onChange={(e) => {
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, constructorId: e.target.value });
                        else setManagerFormSprint({ ...managerFormSprint, constructorId: e.target.value });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Grid</span>
                      <input type="number" value={(managerTab === "results" ? managerFormResult : managerFormSprint).grid || 0} onChange={(e) => {
                        const v = Number(e.target.value);
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, grid: v });
                        else setManagerFormSprint({ ...managerFormSprint, grid: v });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Position</span>
                      <input type="number" value={(managerTab === "results" ? managerFormResult : managerFormSprint).position || 0} onChange={(e) => {
                        const v = Number(e.target.value);
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, position: v });
                        else setManagerFormSprint({ ...managerFormSprint, position: v });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Pos Text</span>
                      <input type="text" value={(managerTab === "results" ? managerFormResult : managerFormSprint).positionText || ""} onChange={(e) => {
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, positionText: e.target.value });
                        else setManagerFormSprint({ ...managerFormSprint, positionText: e.target.value });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Points</span>
                      <input type="number" value={(managerTab === "results" ? managerFormResult : managerFormSprint).points || 0} onChange={(e) => {
                        const v = Number(e.target.value);
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, points: v });
                        else setManagerFormSprint({ ...managerFormSprint, points: v });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Status</span>
                      <input type="text" value={(managerTab === "results" ? managerFormResult : managerFormSprint).status || ""} onChange={(e) => {
                        if (managerTab === "results") setManagerFormResult({ ...managerFormResult, status: e.target.value });
                        else setManagerFormSprint({ ...managerFormSprint, status: e.target.value });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    {managerTab === "results" && (
                      <div>
                        <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Time</span>
                        <input type="text" value={managerFormResult.time || ""} onChange={(e) => setManagerFormResult({ ...managerFormResult, time: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                      </div>
                    )}
                    {managerTab === "results" && (
                      <div>
                        <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">FL Rank</span>
                        <input type="number" value={managerFormResult.fastestLapRank ?? ""} onChange={(e) => setManagerFormResult({ ...managerFormResult, fastestLapRank: e.target.value ? Number(e.target.value) : undefined })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                      </div>
                    )}
                    {managerTab === "results" && (
                      <div>
                        <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">FL Time</span>
                        <input type="text" value={managerFormResult.fastestLapTime || ""} onChange={(e) => setManagerFormResult({ ...managerFormResult, fastestLapTime: e.target.value || undefined })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                      </div>
                    )}
                    {managerTab === "results" && (
                      <div>
                        <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">FL Speed</span>
                        <input type="text" value={managerFormResult.fastestLapSpeed || ""} onChange={(e) => setManagerFormResult({ ...managerFormResult, fastestLapSpeed: e.target.value || undefined })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                      </div>
                    )}
                  </>
                )}
                {managerTab === "qualifying" && (
                  <>
                    <div className="col-span-2">
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">ID</span>
                      <input type="text" disabled={!!managerEditingId} value={managerFormQualifying.id || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, id: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Driver ID</span>
                      <input type="text" value={managerFormQualifying.driverId || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, driverId: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Constructor ID</span>
                      <input type="text" value={managerFormQualifying.constructorId || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, constructorId: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Position</span>
                      <input type="number" value={managerFormQualifying.position || 0} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, position: Number(e.target.value) })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Q1</span>
                      <input type="text" value={managerFormQualifying.q1 || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, q1: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Q2</span>
                      <input type="text" value={managerFormQualifying.q2 || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, q2: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Q3</span>
                      <input type="text" value={managerFormQualifying.q3 || ""} onChange={(e) => setManagerFormQualifying({ ...managerFormQualifying, q3: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                  </>
                )}
                {managerTab === "pitstops" && (
                  <>
                    <div className="col-span-2">
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">ID</span>
                      <input type="text" disabled={!!managerEditingId} value={managerFormPitstop.id || ""} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, id: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Driver ID</span>
                      <input type="text" value={managerFormPitstop.driverId || ""} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, driverId: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Lap</span>
                      <input type="number" value={managerFormPitstop.lap || 0} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, lap: Number(e.target.value) })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Stop</span>
                      <input type="number" value={managerFormPitstop.stop || 1} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, stop: Number(e.target.value) })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Time</span>
                      <input type="text" value={managerFormPitstop.time || ""} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, time: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Duration</span>
                      <input type="text" value={managerFormPitstop.duration || ""} onChange={(e) => setManagerFormPitstop({ ...managerFormPitstop, duration: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                  </>
                )}
                {managerTab === "practices" && (
                  <>
                    <div className="col-span-2">
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">ID</span>
                      <input type="text" disabled={!!managerEditingId} value={managerFormPractice.id || ""} onChange={(e) => setManagerFormPractice({ ...managerFormPractice, id: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Driver</span>
                      <SearchableSelect
                        value={managerFormPractice.driverId || ""}
                        onChange={(v) => setManagerFormPractice({ ...managerFormPractice, driverId: v })}
                        options={drivers.map((d) => ({ value: d.id, label: `${d.code || d.familyName} — ${d.givenName} ${d.familyName}` }))}
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Constructor</span>
                      <SearchableSelect
                        value={managerFormPractice.constructorId || ""}
                        onChange={(v) => setManagerFormPractice({ ...managerFormPractice, constructorId: v })}
                        options={constructors.map((c) => ({ value: c.id, label: c.name }))}
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Session</span>
                      <select value={managerFormPractice.session || "FP1"} onChange={(e) => setManagerFormPractice({ ...managerFormPractice, session: e.target.value as any })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm">
                        <option value="FP1">FP1</option>
                        <option value="FP2">FP2</option>
                        <option value="FP3">FP3</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Position</span>
                      <input type="number" value={managerFormPractice.position || 1} onChange={(e) => {
                        const pos = Number(e.target.value);
                        const gap = autoCalculateGap(pos, managerFormPractice.bestLap || "", managerPractices, managerFormPractice.id);
                        setManagerFormPractice({ ...managerFormPractice, position: pos, gap });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Best Lap</span>
                      <input type="text" value={managerFormPractice.bestLap || ""} onChange={(e) => {
                        const lap = e.target.value;
                        const gap = autoCalculateGap(managerFormPractice.position || 1, lap, managerPractices, managerFormPractice.id);
                        setManagerFormPractice({ ...managerFormPractice, bestLap: lap, gap });
                      }} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Gap</span>
                      <input type="text" value={managerFormPractice.gap || ""} onChange={(e) => setManagerFormPractice({ ...managerFormPractice, gap: e.target.value })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                    <div>
                      <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest">Laps</span>
                      <input type="number" value={managerFormPractice.laps || 0} onChange={(e) => setManagerFormPractice({ ...managerFormPractice, laps: Number(e.target.value) })} className="w-full bg-black/60 border border-white/10 text-white p-2 text-xs rounded-sm" />
                    </div>
                  </>
                )}
              </div>
              <div className="flex justify-end gap-2 mt-3">
                <button onClick={() => { setManagerEditingId(null); setManagerCreating(false); }} className="px-3 py-1.5 border border-white/10 text-[10px] text-[#A1A1AA] hover:text-white transition-colors cursor-pointer rounded-sm">Cancel</button>
                <button onClick={async () => {
                  try {
                    if (managerTab === "results") {
                      if (!managerFormResult.id || !managerFormResult.driverId) { alert("ID and Driver ID required"); return; }
                      await db.saveResult({ ...managerFormResult, raceId: managerRaceId } as RaceResult);
                    } else if (managerTab === "sprint_results") {
                      if (!managerFormSprint.id || !managerFormSprint.driverId) { alert("ID and Driver ID required"); return; }
                      await db.saveSprintResult({ ...managerFormSprint, raceId: managerRaceId } as SprintResult);
                    } else if (managerTab === "qualifying") {
                      if (!managerFormQualifying.id || !managerFormQualifying.driverId) { alert("ID and Driver ID required"); return; }
                      await db.saveQualifyingResult({ ...managerFormQualifying, raceId: managerRaceId } as QualifyingResult);
                    } else if (managerTab === "pitstops") {
                      if (!managerFormPitstop.id || !managerFormPitstop.driverId) { alert("ID and Driver ID required"); return; }
                      await db.savePitStop({ ...managerFormPitstop, raceId: managerRaceId } as PitStop);
                    } else if (managerTab === "practices") {
                      if (!managerFormPractice.id || !managerFormPractice.driverId) { alert("ID and Driver ID required"); return; }
                      await db.savePracticeResult({ ...managerFormPractice, raceId: managerRaceId } as PracticeResult);
                    }
                    triggerFeedback("Record saved.");
                    setManagerEditingId(null);
                    setManagerCreating(false);
                    await loadManagerData(managerRaceId);
                  } catch (err) { console.error(err); alert("Save failed."); }
                }} className="px-3 py-1.5 bg-f1 hover:bg-f1-hover text-white text-[10px] font-bold transition-colors cursor-pointer rounded-sm">Save</button>
              </div>
            </div>
          )}

          {/* Manager data table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse font-medium">
              <thead>
                <tr className="border-b border-white/5 text-[#A1A1AA] uppercase tracking-widest">
                  {managerTab === "results" && <><th className="py-2 px-3">Driver</th><th className="py-2 px-3">Constructor</th><th className="py-2 px-2 text-center">Grid</th><th className="py-2 px-2 text-center">Pos</th><th className="py-2 px-2 text-center">Pts</th><th className="py-2 px-3">Status</th><th className="py-2 px-3">Time</th><th className="py-2 px-2 text-center">FL#</th><th className="py-2 px-3">FL Time</th><th className="py-2 px-2 text-center">FL Speed</th></>}
                  {managerTab === "sprint_results" && <><th className="py-2 px-3">Driver</th><th className="py-2 px-3">Constructor</th><th className="py-2 px-2 text-center">Grid</th><th className="py-2 px-2 text-center">Pos</th><th className="py-2 px-2 text-center">Pts</th><th className="py-2 px-3">Status</th></>}
                  {managerTab === "qualifying" && <><th className="py-2 px-3">Driver</th><th className="py-2 px-3">Constructor</th><th className="py-2 px-2 text-center">Pos</th><th className="py-2 px-3">Q1</th><th className="py-2 px-3">Q2</th><th className="py-2 px-3">Q3</th></>}
                  {managerTab === "pitstops" && <><th className="py-2 px-3">Driver</th><th className="py-2 px-2 text-center">Lap</th><th className="py-2 px-2 text-center">Stop</th><th className="py-2 px-3">Time</th><th className="py-2 px-3">Duration</th></>}
                  {managerTab === "practices" && <><th className="py-2 px-3">Driver</th><th className="py-2 px-3">Constructor</th><th className="py-2 px-2 text-center">Session</th><th className="py-2 px-2 text-center">Pos</th><th className="py-2 px-3">Best Lap</th><th className="py-2 px-3">Gap</th><th className="py-2 px-2 text-center">Laps</th></>}
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {(managerTab === "results" ? managerResults : managerTab === "sprint_results" ? managerSprints : managerTab === "qualifying" ? managerQualifying : managerTab === "pitstops" ? managerPitstops : managerPractices).map((item: any) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    {managerTab === "results" && (
                      <><td className="py-2 px-3 font-semibold text-white">{item.driverId}</td><td className="py-2 px-3">{item.constructorId}</td><td className="py-2 px-2 text-center">{item.grid}</td><td className="py-2 px-2 text-center">{item.position}</td><td className="py-2 px-2 text-center text-f1 font-bold">{item.points}</td><td className="py-2 px-3">{item.status}</td><td className="py-2 px-3">{item.time || "-"}</td><td className="py-2 px-2 text-center">{item.fastestLapRank ?? "-"}</td><td className="py-2 px-3">{item.fastestLapTime || "-"}</td><td className="py-2 px-2 text-center">{item.fastestLapSpeed || "-"}</td></>
                    )}
                    {managerTab === "sprint_results" && (
                      <><td className="py-2 px-3 font-semibold text-white">{item.driverId}</td><td className="py-2 px-3">{item.constructorId}</td><td className="py-2 px-2 text-center">{item.grid}</td><td className="py-2 px-2 text-center">{item.position}</td><td className="py-2 px-2 text-center text-f1 font-bold">{item.points}</td><td className="py-2 px-3">{item.status}</td></>
                    )}
                    {managerTab === "qualifying" && (
                      <><td className="py-2 px-3 font-semibold text-white">{item.driverId}</td><td className="py-2 px-3">{item.constructorId}</td><td className="py-2 px-2 text-center">{item.position}</td><td className="py-2 px-3">{item.q1 || "-"}</td><td className="py-2 px-3">{item.q2 || "-"}</td><td className="py-2 px-3">{item.q3 || "-"}</td></>
                    )}
                    {managerTab === "pitstops" && (
                      <><td className="py-2 px-3 font-semibold text-white">{item.driverId}</td><td className="py-2 px-2 text-center">{item.lap}</td><td className="py-2 px-2 text-center">{item.stop}</td><td className="py-2 px-3">{item.time}</td><td className="py-2 px-3">{item.duration}</td></>
                    )}
                    {managerTab === "practices" && (
                      <><td className="py-2 px-3 font-semibold text-white">{item.driverId}</td><td className="py-2 px-3">{item.constructorId}</td><td className="py-2 px-2 text-center">{item.session}</td><td className="py-2 px-2 text-center">{item.position}</td><td className="py-2 px-3">{item.bestLap}</td><td className="py-2 px-3">{item.gap}</td><td className="py-2 px-2 text-center">{item.laps}</td></>
                    )}
                    <td className="py-2 px-3 text-right space-x-1.5 shrink-0">
                      <button onClick={() => {
                        setManagerCreating(false);
                        setManagerEditingId(item.id);
                        if (managerTab === "results") setManagerFormResult({ ...item });
                        else if (managerTab === "sprint_results") setManagerFormSprint({ ...item });
                        else if (managerTab === "qualifying") setManagerFormQualifying({ ...item });
                        else if (managerTab === "pitstops") setManagerFormPitstop({ ...item });
                        else if (managerTab === "practices") setManagerFormPractice({ ...item });
                      }} className="p-1 border border-white/5 hover:border-f1/30 hover:bg-f1/10 text-[#A1A1AA] hover:text-f1 transition-colors cursor-pointer rounded-sm">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={async () => {
                        if (confirm(`Delete ${item.id}?`)) {
                          try {
                            if (managerTab === "results") await db.deleteResult(item.id);
                            else if (managerTab === "sprint_results") await db.deleteSprintResult(item.id);
                            else if (managerTab === "qualifying") await db.deleteQualifyingResult(item.id);
                            else if (managerTab === "pitstops") await db.deletePitStop(item.id);
                            else if (managerTab === "practices") await db.deletePracticeResult(item.id);
                            triggerFeedback("Deleted.");
                            await loadManagerData(managerRaceId);
                          } catch (err) { console.error(err); }
                        }
                      }} className="p-1 border border-white/5 hover:border-red-500/20 hover:bg-red-500/5 text-[#A1A1AA] hover:text-red-500 transition-colors cursor-pointer rounded-sm">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
                {(managerTab === "results" ? managerResults : managerTab === "sprint_results" ? managerSprints : managerTab === "qualifying" ? managerQualifying : managerTab === "pitstops" ? managerPitstops : managerPractices).length === 0 && (
                  <tr><td colSpan={9} className="py-8 text-center text-[#A1A1AA] text-[10px]">No entries found for this race.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}

const tables: { id: ActiveTable; label: string; icon: ReactNode }[] = [
  { id: "drivers", label: "Drivers", icon: <Award className="w-4 h-4" /> },
  { id: "constructors", label: "Teams", icon: <Layers className="w-4 h-4" /> },
  { id: "circuits", label: "Circuits", icon: <MapPin className="w-4 h-4" /> },
  { id: "races", label: "Races", icon: <Calendar className="w-4 h-4" /> },
  { id: "banners", label: "Banners", icon: <Flame className="w-4 h-4" /> },
  { id: "practices", label: "Practices", icon: <RefreshCw className="w-4 h-4" /> },
  { id: "results", label: "Results", icon: <Award className="w-4 h-4" /> },
  { id: "sprint_results", label: "Sprint Results", icon: <Zap className="w-4 h-4" /> },
  { id: "qualifying", label: "Qualifying", icon: <Flag className="w-4 h-4" /> },
  { id: "pitstops", label: "Pit Stops", icon: <Wrench className="w-4 h-4" /> },
];

function TableSelector({ activeTable, setActiveTable }: { activeTable: ActiveTable; setActiveTable: (t: ActiveTable) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  const filtered = tables.filter((t) =>
    t.label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selected = tables.find((t) => t.id === activeTable);

  return (
    <div className="relative mb-8" ref={ref}>
      <button
        onClick={() => { setOpen(!open); setSearch(""); }}
        className="w-full flex items-center gap-2 bg-black/40 border border-white/10 px-4 py-3 text-xs uppercase font-bold tracking-wider text-white rounded-sm cursor-pointer"
      >
        {selected?.icon}
        <span className="flex-1 text-left">{selected?.label}</span>
        <ChevronDown className={`w-4 h-4 text-[#A1A1AA] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 w-full bg-[#1A1A1A] border border-white/10 rounded-sm shadow-xl">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
            <Search className="w-3.5 h-3.5 text-[#A1A1AA]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tables..."
              className="bg-transparent border-none outline-none text-white text-xs font-mono w-full placeholder:text-[#A1A1AA]"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.map((t) => (
              <button
                key={t.id}
                onClick={() => { setActiveTable(t.id); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-4 py-2.5 text-xs uppercase font-bold tracking-wider cursor-pointer transition-colors ${
                  t.id === activeTable ? "text-f1 bg-f1/10" : "text-[#A1A1AA] hover:text-white hover:bg-white/5"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-4 py-3 text-xs text-[#A1A1AA]">No tables match</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
