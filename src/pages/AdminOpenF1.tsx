import { useState, useEffect } from "react";
import { openf1, type MeetingData, type SessionData, type WeatherData, type RaceControlMessage, type StintData } from "../services/openf1";
import { db, type ImportedWeather, type ImportedRaceControl, type ImportedStint } from "../lib/db";
import type { Race } from "../types";
import { RefreshCw, Globe, ChevronRight, Thermometer, Siren, CircleDot, Database, CheckCircle, AlertTriangle, Calendar, MapPin, Trash2 } from "lucide-react";

type Tab = "weather" | "race-control" | "stints";

export default function AdminOpenF1() {
  const availableYears = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018];
  const [year, setYear] = useState(String(availableYears[0]));
  const [meetings, setMeetings] = useState<MeetingData[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(false);
  const [meetingsError, setMeetingsError] = useState("");

  const [selectedMeeting, setSelectedMeeting] = useState<MeetingData | null>(null);
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const [selectedSession, setSelectedSession] = useState<SessionData | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("weather");

  const [allRaces, setAllRaces] = useState<Race[]>([]);
  const [selectedRaceId, setSelectedRaceId] = useState("");

  const [weather, setWeather] = useState<WeatherData[]>([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [raceControl, setRaceControl] = useState<RaceControlMessage[]>([]);
  const [rcLoading, setRcLoading] = useState(false);
  const [stints, setStints] = useState<StintData[]>([]);
  const [stintsLoading, setStintsLoading] = useState(false);

  const [importMsg, setImportMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [importedStatus, setImportedStatus] = useState<{ weather: boolean; raceControl: boolean; stints: boolean }>({ weather: false, raceControl: false, stints: false });

  useEffect(() => {
    loadMeetings();
    db.getRaces().then((races) => setAllRaces(races.sort((a, b) => b.season - a.season || a.round - b.round)));
  }, [year]);

  useEffect(() => {
    if (!selectedRaceId) { setImportedStatus({ weather: false, raceControl: false, stints: false }); return; }
    Promise.all([
      db.getOpenF1Weather(selectedRaceId),
      db.getOpenF1RaceControl(selectedRaceId),
      db.getOpenF1Stints(selectedRaceId),
    ]).then(([w, rc, s]) => {
      setImportedStatus({ weather: w.length > 0, raceControl: rc.length > 0, stints: s.length > 0 });
    });
  }, [selectedRaceId]);

  async function loadMeetings() {
    setMeetingsLoading(true);
    setMeetingsError("");
    setSelectedMeeting(null);
    setSelectedSession(null);
    setSelectedRaceId("");
    setImportMsg(null);
    const res = await openf1.getMeetings({ year });
    if (res.success) {
      setMeetings(res.data.sort((a, b) => a.dateStart.localeCompare(b.dateStart)));
    } else {
      setMeetingsError(res.message);
    }
    setMeetingsLoading(false);
  }

  async function loadSessions(meeting: MeetingData) {
    setSelectedMeeting(meeting);
    setSelectedSession(null);
    setImportMsg(null);
    setSessionsLoading(true);
    const res = await openf1.getSessions({ meeting_key: String(meeting.meetingKey) });
    if (res.success) {
      setSessions(res.data.sort((a, b) => a.dateStart.localeCompare(b.dateStart)));
    }
    setSessionsLoading(false);
  }

  async function handleSessionClick(session: SessionData) {
    setSelectedSession(session);
    setActiveTab("weather");
    setImportMsg(null);
    loadTabData(session, "weather");
  }

  async function loadTabData(session: SessionData, tab: Tab) {
    const sk = String(session.sessionKey);
    const mk = String(session.meetingKey);

    switch (tab) {
      case "weather":
        setWeatherLoading(true);
        const wr = await openf1.getWeather({ session_key: sk, meeting_key: mk });
        setWeather(wr.data);
        setWeatherLoading(false);
        break;
      case "race-control":
        setRcLoading(true);
        const rc = await openf1.getRaceControl({ session_key: sk, meeting_key: mk });
        setRaceControl(rc.data);
        setRcLoading(false);
        break;
      case "stints":
        setStintsLoading(true);
        const st = await openf1.getStints({ session_key: sk });
        setStints(st.data);
        setStintsLoading(false);
        break;
    }
  }

  function handleTabSwitch(tab: Tab) {
    setActiveTab(tab);
    setImportMsg(null);
    if (selectedSession) loadTabData(selectedSession, tab);
  }

  async function importWeather() {
    if (!selectedRaceId) { setImportMsg({ type: "error", text: "Select a race first" }); return; }
    const items: ImportedWeather[] = weather.map((w) => ({
      raceId: selectedRaceId,
      sessionKey: selectedSession?.sessionKey || 0,
      temperature: w.temperature,
      humidity: w.humidity,
      windSpeed: w.windSpeed,
      trackTemperature: w.trackTemperature,
      rainfall: w.rainfall,
      importedAt: new Date().toISOString(),
    }));
    await db.saveOpenF1Weather(items);
    setImportedStatus((s) => ({ ...s, weather: true }));
    setImportMsg({ type: "success", text: `Imported ${items.length} weather data point(s)` });
  }

  async function importRaceControl() {
    if (!selectedRaceId) { setImportMsg({ type: "error", text: "Select a race first" }); return; }
    const items: ImportedRaceControl[] = raceControl.map((rc) => ({
      raceId: selectedRaceId,
      sessionKey: selectedSession?.sessionKey || 0,
      category: rc.category,
      flag: rc.flag ?? "",
      driverNumber: rc.driverNumber,
      lapNumber: rc.lapNumber,
      message: rc.message,
      date: rc.date,
      scope: rc.scope,
      importedAt: new Date().toISOString(),
    }));
    await db.saveOpenF1RaceControl(items);
    setImportedStatus((s) => ({ ...s, raceControl: true }));
    setImportMsg({ type: "success", text: `Imported ${items.length} race control message(s)` });
  }

  async function importStints() {
    if (!selectedRaceId) { setImportMsg({ type: "error", text: "Select a race first" }); return; }
    const items: ImportedStint[] = stints.map((s) => ({
      raceId: selectedRaceId,
      sessionKey: selectedSession?.sessionKey || 0,
      stintNumber: s.stintNumber,
      driverNumber: s.driverNumber,
      lapStart: s.lapStart,
      lapEnd: s.lapEnd,
      compound: s.compound,
      tyreAgeAtStart: s.tyreAgeAtStart,
      importedAt: new Date().toISOString(),
    }));
    await db.saveOpenF1Stints(items);
    setImportedStatus((s) => ({ ...s, stints: true }));
    setImportMsg({ type: "success", text: `Imported ${items.length} stint(s)` });
  }

  async function deleteImportedData(tab: Tab) {
    if (!selectedRaceId) return;
    if (!window.confirm(`Delete all ${tab} data for this race?`)) return;
    setImportMsg(null);
    switch (tab) {
      case "weather":
        await db.deleteOpenF1Weather(selectedRaceId);
        setWeather([]);
        setImportedStatus((s) => ({ ...s, weather: false }));
        break;
      case "race-control":
        await db.deleteOpenF1RaceControl(selectedRaceId);
        setRaceControl([]);
        setImportedStatus((s) => ({ ...s, raceControl: false }));
        break;
      case "stints":
        await db.deleteOpenF1Stints(selectedRaceId);
        setStints([]);
        setImportedStatus((s) => ({ ...s, stints: false }));
        break;
    }
    setImportMsg({ type: "success", text: `${tab} data deleted for this race` });
  }

  const tabs: { id: Tab; label: string; icon: typeof Thermometer }[] = [
    { id: "weather", label: "Weather", icon: Thermometer },
    { id: "race-control", label: "Race Control", icon: Siren },
    { id: "stints", label: "Stints", icon: CircleDot },
  ];

  function backToMeetings() { setSelectedMeeting(null); setSelectedSession(null); setImportMsg(null); }
  function backToSessions() { setSelectedSession(null); setImportMsg(null); }

  const filteredRaces = allRaces.filter((r) => selectedMeeting ? r.season === parseInt(year) : true);

  return (
    <div className="min-h-screen bg-black text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border border-white/5 bg-[#111111] p-6 md:p-8 mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-5 h-5 text-f1-red" />
            <h1 className="font-display font-black text-xl uppercase">OpenF1 Database Importer</h1>
          </div>
          <p className="text-xs text-text-secondary max-w-xl">
            Browse OpenF1 sessions, then import weather, race control, and stint data into the database. Imported data displays on race detail pages.
          </p>
        </div>

        {/* Year selector */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <Calendar className="w-4 h-4 text-text-secondary" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary mr-2">Season</span>
          {availableYears.map((y) => (
            <button
              key={y}
              onClick={() => setYear(String(y))}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                year === String(y) ? "bg-[#E10600] text-white" : "bg-white/5 text-text-secondary hover:text-white hover:bg-white/10"
              }`}
            >
              {y}
            </button>
          ))}
          <button
            onClick={loadMeetings}
            className="ml-auto flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-white/5 text-text-secondary hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${meetingsLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
        <p className="text-[10px] text-text-secondary mb-4">
          Defaulting to the latest supported season. Select a future year only if your backend OpenF1 token is configured.
        </p>

        {meetingsError && (
          <div className="border border-red-500/20 bg-red-500/5 p-4 mb-6 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-xs text-red-400">{meetingsError}</span>
          </div>
        )}

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-text-secondary mb-4">
          <span className="text-white font-bold">{year} Season</span>
          {selectedMeeting && (
            <>
              <ChevronRight className="w-3 h-3" />
              <button onClick={backToMeetings} className="hover:text-white transition-colors cursor-pointer">{selectedMeeting.meetingName}</button>
            </>
          )}
          {selectedSession && (
            <>
              <ChevronRight className="w-3 h-3" />
              <button onClick={backToSessions} className="hover:text-white transition-colors cursor-pointer">{selectedSession.sessionName}</button>
            </>
          )}
        </div>

        {meetingsLoading && (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-6 h-6 text-f1-red animate-spin" />
          </div>
        )}

        {/* Meetings list */}
        {!meetingsLoading && !selectedMeeting && meetings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {meetings.map((m) => (
              <button
                key={m.meetingKey}
                onClick={() => loadSessions(m)}
                className="text-left border border-white/5 bg-[#111111] p-4 hover:bg-white/[0.04] transition-colors cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-f1-red transition-colors">{m.meetingName}</p>
                    <p className="text-[10px] text-text-secondary mt-0.5">{m.circuitShortName}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-secondary group-hover:text-white transition-colors shrink-0" />
                </div>
                <div className="flex items-center gap-3 text-[9px] text-text-secondary mt-2 pt-2 border-t border-white/5">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{m.countryName}</span>
                  <span>{new Date(m.dateStart).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {!meetingsLoading && meetings.length === 0 && !meetingsError && !selectedMeeting && (
          <div className="border border-white/5 bg-[#111111] p-10 text-center">
            <Calendar className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-text-secondary">No meetings found for {year}</p>
          </div>
        )}

        {/* Session list + race linker */}
        {selectedMeeting && !selectedSession && (
          <>
            <div className="border border-white/5 bg-[#111111] p-4 mb-4">
              <h2 className="font-display font-bold text-base text-white">{selectedMeeting.meetingName}</h2>
              <p className="text-xs text-text-secondary mt-1">{selectedMeeting.circuitShortName} — {selectedMeeting.countryName}</p>
            </div>

            {/* Race linker dropdown */}
            <div className="border border-white/5 bg-[#111111] p-4 mb-4">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block mb-2">Link to Database Race</label>
              <select
                value={selectedRaceId}
                onChange={(e) => setSelectedRaceId(e.target.value)}
                className="w-full bg-black border border-white/10 text-white text-xs p-3 focus:outline-none focus:border-[#E10600] cursor-pointer"
              >
                <option value="">— Select a race —</option>
                {filteredRaces.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.season} Round {r.round} — {r.name}
                  </option>
                ))}
              </select>
              <p className="text-[9px] text-text-secondary mt-1">Select which database race this OpenF1 meeting corresponds to before importing data.</p>
            </div>

            {sessionsLoading ? (
              <div className="flex items-center justify-center py-10">
                <RefreshCw className="w-5 h-5 text-f1-red animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sessions.map((s) => {
                  const isRace = s.sessionType === "race";
                  const isQuali = s.sessionType === "qualifying";
                  const isPractice = s.sessionType?.startsWith("practice");
                  const isSprint = s.sessionType === "sprint" || s.sessionType === "sprint_qualifying";
                  return (
                    <button
                      key={s.sessionKey}
                      onClick={() => handleSessionClick(s)}
                      className="text-left border border-white/5 bg-[#111111] p-4 hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm ${
                          isRace ? "bg-[#E10600]/20 text-f1-red" :
                          isQuali ? "bg-purple-500/20 text-purple-400" :
                          isPractice ? "bg-blue-500/20 text-blue-400" :
                          isSprint ? "bg-amber-500/20 text-amber-400" :
                          "bg-white/10 text-text-secondary"
                        }`}>{s.sessionType}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-text-secondary group-hover:text-white transition-colors ml-auto shrink-0" />
                      </div>
                      <p className="text-xs font-bold text-white">{s.sessionName}</p>
                      <p className="text-[9px] text-text-secondary mt-1">
                        {new Date(s.dateStart).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Session detail tabs + import */}
        {selectedSession && (
          <div>
            <div className="border border-white/5 bg-[#111111] p-4 mb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-[#E10600]/20 text-f1-red">{selectedSession.sessionType}</span>
              </div>
              <h2 className="font-display font-bold text-base text-white">{selectedSession.sessionName}</h2>
              <p className="text-xs text-text-secondary mt-0.5">{new Date(selectedSession.dateStart).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p>
            </div>

            {/* Tab bar */}
            <div className="flex flex-wrap gap-1 mb-6 border-b border-white/5 pb-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabSwitch(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? "text-f1-red border-b-2 border-[#E10600]"
                        : "text-text-secondary hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Import status */}
            {importMsg && (
              <div className={`p-3 mb-4 flex items-center gap-2 text-xs border ${
                importMsg.type === "success" ? "border-green-500/20 bg-green-500/10 text-green-400" : "border-red-500/20 bg-red-500/10 text-red-400"
              }`}>
                {importMsg.type === "success" ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                {importMsg.text}
              </div>
            )}

            {/* Tab content + import button */}
            <div className="border border-white/5 bg-[#111111] p-4 md:p-6">
              {activeTab === "weather" && renderWeatherData(weather, weatherLoading)}
              {activeTab === "race-control" && renderRaceControlData(raceControl, rcLoading)}
              {activeTab === "stints" && renderStintData(stints, stintsLoading)}

              <div className="mt-6 pt-4 border-t border-white/5 flex flex-wrap items-center gap-3">
                {(() => {
                  const hasExisting = activeTab === "weather" ? importedStatus.weather : activeTab === "race-control" ? importedStatus.raceControl : importedStatus.stints;
                  const dataCount = activeTab === "weather" ? weather.length : activeTab === "race-control" ? raceControl.length : stints.length;
                  return (
                    <>
                      {hasExisting && (
                        <div className="w-full mb-1 flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Data already imported for this race (re-import to overwrite)
                        </div>
                      )}
                      <button
                        onClick={activeTab === "weather" ? importWeather : activeTab === "race-control" ? importRaceControl : importStints}
                        disabled={!selectedRaceId || dataCount === 0}
                        className="flex items-center gap-2 px-6 py-3 bg-[#22c55e] hover:bg-[#16a34a] disabled:bg-gray-800 disabled:text-gray-500 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Database className="w-4 h-4" />
                        Import {tabs.find((t) => t.id === activeTab)?.label} Data{selectedRaceId ? "" : " (select a race first)"}
                      </button>
                      {hasExisting && (
                        <button
                          onClick={() => deleteImportedData(activeTab)}
                          className="flex items-center gap-2 px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer border border-red-500/30"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete {tabs.find((t) => t.id === activeTab)?.label} Data
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function renderWeatherData(data: WeatherData[], loading: boolean) {
  if (loading) return <div className="flex items-center justify-center py-10"><RefreshCw className="w-5 h-5 text-f1-red animate-spin" /></div>;
  if (data.length === 0) return <div className="py-10 text-center text-xs text-text-secondary"><Thermometer className="w-6 h-6 mx-auto mb-2 opacity-50" />No weather data for this session</div>;
  const w = data[0];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
      <div className="border border-white/5 bg-black/30 p-3">
        <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">Air Temp</p>
        <p className="text-sm font-black text-white font-mono mt-1">{w.temperature !== null ? `${w.temperature}°C` : "—"}</p>
      </div>
      <div className="border border-white/5 bg-black/30 p-3">
        <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">Track Temp</p>
        <p className="text-sm font-black text-white font-mono mt-1">{w.trackTemperature !== null ? `${w.trackTemperature}°C` : "—"}</p>
      </div>
      <div className="border border-white/5 bg-black/30 p-3">
        <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">Humidity</p>
        <p className="text-sm font-black text-white font-mono mt-1">{w.humidity !== null ? `${w.humidity}%` : "—"}</p>
      </div>
      <div className="border border-white/5 bg-black/30 p-3">
        <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">Wind</p>
        <p className="text-sm font-black text-white font-mono mt-1">{w.windSpeed !== null ? `${w.windSpeed} m/s` : "—"}</p>
      </div>
      <div className="border border-white/5 bg-black/30 p-3">
        <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">Rainfall</p>
        <p className="text-sm font-black text-white font-mono mt-1">{w.rainfall !== null ? (w.rainfall > 0 ? `${w.rainfall} mm` : "Dry") : "—"}</p>
      </div>
    </div>
  );
}

function renderRaceControlData(data: RaceControlMessage[], loading: boolean) {
  if (loading) return <div className="flex items-center justify-center py-10"><RefreshCw className="w-5 h-5 text-f1-red animate-spin" /></div>;
  if (data.length === 0) return <div className="py-10 text-center text-xs text-text-secondary"><Siren className="w-6 h-6 mx-auto mb-2 opacity-50" />No race control messages</div>;
  return (
    <div className="max-h-80 overflow-y-auto space-y-1">
      {data.slice(0, 100).map((msg, i) => (
        <div key={i} className="flex items-start gap-3 p-2 border-b border-white/[0.02] hover:bg-white/[0.02] text-xs">
          <div className="shrink-0 w-12 text-center">
            {msg.flag && (
              <span className={`text-[8px] font-black uppercase px-1 py-0.5 rounded-sm ${
                msg.flag === "RED" ? "bg-red-500/20 text-red-400" :
                msg.flag === "YELLOW" ? "bg-yellow-500/20 text-yellow-400" :
                msg.flag === "GREEN" ? "bg-green-500/20 text-green-400" :
                msg.flag === "BLUE" ? "bg-blue-500/20 text-blue-400" :
                msg.flag === "CHEQUERED" ? "bg-white/10 text-white" : "bg-white/5 text-text-secondary"
              }`}>{msg.flag}</span>
            )}
          </div>
          <div className="flex-1">
            <p className="text-white">{msg.message}</p>
            <p className="text-[9px] text-text-secondary mt-0.5">
              {msg.driverNumber && <span className="mr-2 text-f1-red">#{msg.driverNumber}</span>}
              {msg.lapNumber && <span className="mr-2">Lap {msg.lapNumber}</span>}
            </p>
          </div>
          <span className="text-[9px] text-text-secondary shrink-0">{new Date(msg.date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
        </div>
      ))}
      {data.length > 100 && <p className="text-[9px] text-text-secondary text-center pt-2">Showing 100 of {data.length} messages</p>}
    </div>
  );
}

function renderStintData(data: StintData[], loading: boolean) {
  if (loading) return <div className="flex items-center justify-center py-10"><RefreshCw className="w-5 h-5 text-f1-red animate-spin" /></div>;
  if (data.length === 0) return <div className="py-10 text-center text-xs text-text-secondary"><CircleDot className="w-6 h-6 mx-auto mb-2 opacity-50" />No stint data for this session</div>;
  return (
    <div className="overflow-x-auto max-h-80 overflow-y-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-text-secondary">
            <th className="py-2 px-2 text-left">Driver</th>
            <th className="py-2 px-2 text-center">Stint</th>
            <th className="py-2 px-2 text-center">Laps</th>
            <th className="py-2 px-2 text-center">Compound</th>
            <th className="py-2 px-2 text-right">Tyre Age</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.03]">
          {data.map((s, i) => {
            const compoundColor =
              s.compound === "SOFT" ? "#E10600" :
              s.compound === "MEDIUM" ? "#fbbf24" :
              s.compound === "HARD" ? "#f5f5f5" :
              s.compound === "INTERMEDIATE" ? "#22c55e" :
              s.compound === "WET" ? "#3b82f6" : "#A1A1AA";
            const compoundLabel =
              s.compound === "SOFT" ? "S" :
              s.compound === "MEDIUM" ? "M" :
              s.compound === "HARD" ? "H" :
              s.compound === "INTERMEDIATE" ? "I" :
              s.compound === "WET" ? "W" : s.compound;
            return (
              <tr key={i} className="hover:bg-white/[0.02]">
                <td className="py-2 px-2 font-bold text-white">#{s.driverNumber}</td>
                <td className="py-2 px-2 text-center text-white">{s.stintNumber}</td>
                <td className="py-2 px-2 text-center font-mono text-white">{s.lapStart}-{s.lapEnd}</td>
                <td className="py-2 px-2 text-center">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[9px] font-black uppercase tracking-wider"
                    style={{ backgroundColor: `${compoundColor}20`, color: compoundColor }}>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: compoundColor }} />
                    {compoundLabel}
                  </span>
                </td>
                <td className="py-2 px-2 text-right text-text-secondary font-mono">{s.tyreAgeAtStart} laps</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
