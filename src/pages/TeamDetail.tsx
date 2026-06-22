import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor, Driver, RaceResult, Race, SprintResult } from "../types";
import { getConstructorDriverIds } from "../lib/teamLinks";
import { RefreshCw, AlertTriangle, ArrowLeft, Calendar, Trophy, Users } from "lucide-react";

export default function TeamDetail() {
  const { id } = useParams<{ id: string }>();
  const [team, setTeam] = useState<Constructor | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [sprintResults, setSprintResults] = useState<SprintResult[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);
  const [driverRecordTab, setDriverRecordTab] = useState<"wins" | "podiums" | "poles" | "points">("wins");
  const [selectedResultYear, setSelectedResultYear] = useState<number>(0);
  const [ageTab, setAgeTab] = useState<"oldest" | "youngest">("oldest");

  useEffect(() => {
    async function fetchTeamData() {
      if (!id) return;
      try {
        setLoading(true);
        const [loadedTeam, loadedAllDrivers, loadedResults, loadedAllResults, loadedRaces, loadedSprints] = await Promise.all([
          db.getConstructor(id),
          db.getDrivers(),
          db.getConstructorResults(id),
          db.getResults(),
          db.getRaces(),
          db.getSprintResults()
        ]);

        if (loadedTeam) {
          setTeam(loadedTeam);

          const activeDriverIds = getConstructorDriverIds(loadedTeam.id, loadedAllResults, loadedRaces);
          const activeDrivers = loadedAllDrivers.filter((dr) => activeDriverIds.includes(dr.id));
          setDrivers(activeDrivers);
        }

        setAllDrivers(loadedAllDrivers);
        setResults(loadedResults);
        setSprintResults(loadedSprints);
        setRaces(loadedRaces);

        const seasons = [...new Set(loadedRaces.filter((r) => loadedResults.some((res) => res.raceId === r.id)).map((r) => r.season))].sort((a, b) => b - a);
        if (seasons.length > 0 && selectedResultYear === 0) {
          setSelectedResultYear(seasons[0]);
        }
      } catch (err) {
        console.error("Error fetching team classification data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTeamData();
  }, [id]);

  const driverMap: Map<string, Driver> = new Map(allDrivers.map((d) => [d.id, d]));
  const driverStats: Record<string, { wins: number; podiums: number; poles: number; points: number }> = {};
  for (const r of results) {
    if (!driverStats[r.driverId]) driverStats[r.driverId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    driverStats[r.driverId].points += r.points;
    if (r.position === 1) driverStats[r.driverId].wins += 1;
    if (r.position >= 1 && r.position <= 3) driverStats[r.driverId].podiums += 1;
    if (Number(r.grid) === 1) driverStats[r.driverId].poles += 1;
  }
  const teamSprintResults = sprintResults.filter((s) => s.constructorId === id);
  for (const s of teamSprintResults) {
    if (!driverStats[s.driverId]) driverStats[s.driverId] = { wins: 0, podiums: 0, poles: 0, points: 0 };
    driverStats[s.driverId].points += s.points;
  }
  const winsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.wins - a.wins);
  const podiumsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.podiums - a.podiums);
  const polesRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.poles - a.poles);
  const pointsRanking = Object.entries(driverStats).sort(([, a], [, b]) => b.points - a.points);

  // Previous drivers (have results for this team but are not current active)
  const allTeamDriverIds = [...new Set(results.map((r) => r.driverId as string))] as string[];
  const activeDriverIds = new Set(drivers.map((d) => d.id));
  const previousDriverIds = allTeamDriverIds.filter((did) => !activeDriverIds.has(did));
  const previousDrivers = previousDriverIds
    .map((did) => driverMap.get(did))
    .filter((d): d is Driver => d != null);

  const raceSeasonMap: Map<string, number> = new Map(races.map((r) => [r.id, r.season]));
  const yearVals: number[] = results.map((r) => raceSeasonMap.get(r.raceId)).filter((x): x is number => x != null);
  const resultYears = [...new Set(yearVals)].sort((a, b) => b - a);

  // Winners age analysis
  const teamWins = results.filter((r) => r.position === 1);
  const winnersWithAge = teamWins
    .map((r) => {
      const driver = driverMap.get(r.driverId);
      const race = races.find((rc) => rc.id === r.raceId);
      if (!driver?.dateOfBirth || !race?.date) return null;
      const birthDate = new Date(driver.dateOfBirth);
      const raceDate = new Date(race.date);
      const ageMs = raceDate.getTime() - birthDate.getTime();
      const ageYears = ageMs / (365.25 * 24 * 60 * 60 * 1000);
      return { ...r, driver, race, age: ageYears };
    })
    .filter((x): x is NonNullable<typeof x> => x != null);

  const oldestWinners = [...winnersWithAge].sort((a, b) => b.age - a.age).slice(0, 5);
  const youngestWinners = [...winnersWithAge].sort((a, b) => a.age - b.age).slice(0, 5);
  const yearRaceIds = new Set(races.filter((r) => r.season === selectedResultYear).map((r) => r.id));
  const filteredResults = results.filter((r) => yearRaceIds.has(r.raceId));

  if (loading) {
    return (
      <div className="min-h-screen bg-[#14181C] flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E8002D] animate-spin" />
        <p className="text-xs text-[#8899a6] uppercase tracking-widest" style={{ fontFamily: "var(--font-display)" }}>Loading team data...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-[#14181C] text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16">
          <AlertTriangle className="w-12 h-12 text-[#E8002D] mx-auto mb-4" />
          <h1 className="font-bold text-xl mb-2" style={{ fontFamily: "var(--font-display)" }}>Team Not Found</h1>
          <p className="text-[#8899a6] text-sm mb-6">This constructor could not be found in the database.</p>
          <Link to="/teams" className="inline-block bg-[#E8002D] text-white text-xs font-bold px-6 py-3 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>
            Back to Teams
          </Link>
        </div>
      </div>
    );
  }

  // Driver titles (total championships of all drivers who drove for this team)
  const allTeamDriverIdSet: string[] = [];
  for (const r of results) {
    if (!allTeamDriverIdSet.includes(r.driverId)) allTeamDriverIdSet.push(r.driverId);
  }
  let totalDriverTitles = 0;
  for (const did of allTeamDriverIdSet) {
    totalDriverTitles += driverMap.get(did)?.championships || 0;
  }
  const teamYearsActive = resultYears.length > 0 ? `${resultYears[resultYears.length - 1]}–Present` : "";
  const polePositions = results.filter((result) => Number(result.grid) === 1).length;
  const totalPoints = results.reduce((sum, r) => sum + r.points, 0) + teamSprintResults.reduce((sum, s) => sum + s.points, 0);
  const teamPodiums = results.filter((r) => r.position >= 1 && r.position <= 3).length + teamSprintResults.filter((s) => s.position >= 1 && s.position <= 3).length;

  const recordTabs = [
    { key: "wins" as const, label: "Wins" },
    { key: "podiums" as const, label: "Podiums" },
    { key: "poles" as const, label: "Poles" },
    { key: "points" as const, label: "Points" },
  ];

  const rankingData: Record<string, [string, { wins: number; podiums: number; poles: number; points: number }][]> = {
    wins: winsRanking,
    podiums: podiumsRanking,
    poles: polesRanking,
    points: pointsRanking,
  };

  // Team pairings data
  const pairingData: Record<string, { drivers: string[]; points: number; wins: number; podiums: number }> = {};
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (season === undefined) continue;
    const key = `${season}`;
    if (!pairingData[key]) pairingData[key] = { drivers: [], points: 0, wins: 0, podiums: 0 };
    if (!pairingData[key].drivers.includes(r.driverId)) pairingData[key].drivers.push(r.driverId);
    pairingData[key].points += r.points;
    if (r.position === 1) pairingData[key].wins += 1;
    if (r.position >= 1 && r.position <= 3) pairingData[key].podiums += 1;
  }
  for (const s of teamSprintResults) {
    const race = races.find(r => r.id === s.raceId);
    if (!race) continue;
    const key = `${race.season}`;
    if (!pairingData[key]) pairingData[key] = { drivers: [], points: 0, wins: 0, podiums: 0 };
    if (!pairingData[key].drivers.includes(s.driverId)) pairingData[key].drivers.push(s.driverId);
    pairingData[key].points += s.points;
  }
  const pairingEntries = Object.entries(pairingData).sort(([, a], [, b]) => b.points - a.points);
  const mostSuccessfulPairing = pairingEntries.length > 0 ? pairingEntries[0] : null;
  const highestPointsSeason = pairingEntries.length > 0 ? pairingEntries[0] : null;
  const highestWinsSeason = [...pairingEntries].sort(([, a], [, b]) => b.wins - a.wins)[0] || null;
  const highestPodiumsSeason = [...pairingEntries].sort(([, a], [, b]) => b.podiums - a.podiums)[0] || null;

  const getPairingLabel = (drivers: string[]) => drivers.map((did) => driverMap.get(did)).filter(Boolean).map((d) => `${d!.givenName} ${d!.familyName}`).join(" & ") || drivers.join(", ");
  const getGreatestPairings = () => pairingEntries.filter(([, data]) => data.drivers.length >= 2).slice(0, 5);

  // Greatest & Hall of Fame drivers
  const greatestDrivers = Object.entries(driverStats).sort(([, a], [, b]) => b.points - a.points).slice(0, 5);
  const hofDrivers = Object.entries(driverStats)
    .filter(([did]) => (driverMap.get(did)?.championships || 0) > 0)
    .sort(([, a], [, b]) => b.points - a.points);

  return (
    <div className="bg-[#14181C] min-h-screen text-white">
      {/* === Hero (60vh) === */}
      <div className="relative h-[60vh] overflow-hidden">
        {team.bannerUrl || team.imageUrl ? (
          <img
            src={team.bannerUrl || team.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#14181C] via-[#14181C]/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14181C] via-[#14181C]/30 to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 flex items-end pb-10">
          <div className="max-w-[1300px] mx-auto px-6 w-full">
            <div className="flex gap-8 items-end">
              {/* Logo */}
              <div className="w-28 md:w-36 shrink-0">
                <img
                  src={team.logoUrl || team.imageUrl}
                  alt={`${team.name} logo`}
                  referrerPolicy="no-referrer"
                  className="w-full object-contain"
                />
              </div>

              {/* Team Identity */}
              <div className="flex-1 min-w-0 pb-1">
                <Link
                  to="/teams"
                  className="inline-flex items-center gap-1 text-[10px] text-[#8899a6] hover:text-white transition-colors mb-2 uppercase tracking-wider"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Teams</span>
                </Link>
                <p className="text-[10px] uppercase tracking-widest text-[#8899a6] font-semibold mb-1" style={{ fontFamily: "var(--font-display)" }}>
                  Team Identity
                </p>
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black leading-none" style={{ fontFamily: "var(--font-display)" }}>
                  {team.name}
                </h1>
                <p className="text-sm text-[#8899a6] mt-2 font-semibold">{teamYearsActive}</p>

                {/* Stats row */}
                <div className="flex flex-wrap gap-6 mt-4">
                  <div>
                    <span className="text-xl md:text-2xl font-black" style={{ fontFamily: "var(--font-display)" }}>{team.championships}</span>
                    <span className="text-[10px] text-[#8899a6] ml-1.5 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Constructor Titles</span>
                  </div>
                  <div>
                    <span className="text-xl md:text-2xl font-black" style={{ fontFamily: "var(--font-display)" }}>{totalDriverTitles}</span>
                    <span className="text-[10px] text-[#8899a6] ml-1.5 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Driver Titles</span>
                  </div>
                  <div>
                    <span className="text-xl md:text-2xl font-black" style={{ fontFamily: "var(--font-display)" }}>{team.wins}</span>
                    <span className="text-[10px] text-[#8899a6] ml-1.5 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Wins</span>
                  </div>
                </div>


              </div>
            </div>
          </div>
        </div>
      </div>

      {/* === Team Snapshot === */}
      <div className="max-w-[1300px] mx-auto px-6 mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Championships</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{team.championships}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Wins</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{team.wins}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Podiums</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{teamPodiums}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Poles</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{polePositions}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Points</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{totalPoints}</span>
          </div>
        </div>
      </div>
      <div className="max-w-[1300px] mx-auto px-6 mt-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10 pb-20">

        {/* === LEFT SIDEBAR === */}
        <div className="space-y-8">
          {/* About */}
          <div>
            <h3 className="text-[#8899a6] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>About</h3>
            <p className="text-sm leading-relaxed text-gray-300">
              {team.biography}
            </p>
          </div>

          {/* Details */}
          <div>
            <h3 className="text-[#8899a6] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>Details</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#8899a6]">Nationality</span>
                <span className="text-right">{team.nationality}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#8899a6]">Championships</span>
                <span className="font-semibold">{team.championships}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#8899a6]">Standings Position</span>
                <span className="font-semibold">P{team.position || "—"}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#8899a6]">Grand Prix Wins</span>
                <span className="font-semibold">{team.wins}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#8899a6]">All-Time Points</span>
                <span className="font-semibold">{totalPoints}</span>
              </div>
            </div>
          </div>

          {/* Team color accent */}
          <div>
            <h3 className="text-[#8899a6] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>Team Color</h3>
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-sm border border-white/5"
                style={{ backgroundColor: team.colorCode }}
              />
              <span className="text-sm text-gray-300 font-mono">{team.colorCode}</span>
            </div>
          </div>
        </div>

        {/* === RIGHT CONTENT === */}
        <div className="space-y-12">

          {/* === Active Drivers (Cast) === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              Active Drivers
              <span className="text-[#8899a6] font-normal text-xs">({drivers.length})</span>
            </h2>
            {drivers.length > 0 ? (
              <div className="space-y-2">
                {drivers.map((dr, idx) => (
                  <Link
                    key={dr.id}
                    to={`/drivers/${dr.id}`}
                    className="group flex items-center gap-3 relative overflow-hidden"
                    style={{
                      height: "68px",
                      backgroundColor: "#1E1E2A",
                      border: "1px solid #38383F",
                      borderLeftWidth: "4px",
                      borderLeftColor: team.colorCode || "#E8002D",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E8002D";
                      (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                      (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                    }}
                  >
                    <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />

                    <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                      <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                        {idx + 1}
                      </span>
                    </div>

                    <div className="relative z-10 flex-1 min-w-0 pr-3">
                      <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                        #{dr.permanentNumber} &middot; {dr.code}
                      </span>
                      <div style={{ fontFamily: "var(--font-display)" }}>
                        <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                        <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                      </div>
                    </div>

                    {dr.imageUrlEven && (
                      <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                        <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#8899a6]">No active drivers found for this team.</p>
            )}
          </section>

          {/* === Previous Drivers === */}
          {previousDrivers.length > 0 && (
            <section>
              <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                Previous Drivers
                <span className="text-[#8899a6] font-normal text-xs">({previousDrivers.length})</span>
              </h2>
              <div className="space-y-2">
                {previousDrivers.map((dr) => {
                  const pts = driverStats[dr.id]?.points || 0;
                  return (
                    <Link
                      key={dr.id}
                      to={`/drivers/${dr.id}`}
                      className="group flex items-center gap-3 relative overflow-hidden"
                      style={{
                        height: "68px",
                        backgroundColor: "#1E1E2A",
                        border: "1px solid #38383F",
                        borderLeftWidth: "4px",
                        borderLeftColor: team.colorCode || "#E8002D",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E8002D";
                        (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                        (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                      }}
                    >
                      <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />

                      <div className="relative z-10 flex-1 min-w-0 px-4">
                        <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                          #{dr.permanentNumber} &middot; {dr.code}
                        </span>
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                          <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                        </div>
                      </div>

                      <div className="relative z-10 shrink-0 pr-4 text-right">
                        <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{pts}</span>
                        <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                      </div>

                      {dr.imageUrlEven && (
                        <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                          <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
          </section>
          )}

          {/* === Winner Age Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Winner Age Records
            </h2>

            {(() => {
              return (
                <>
                  <div className="flex border-b border-white/5 mb-4">
                    {[{ key: "oldest" as const, label: "Oldest" }, { key: "youngest" as const, label: "Youngest" }].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => setAgeTab(key)}
                        className={`px-4 py-2 text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                          ageTab === key
                            ? "text-white border-b-2 border-[#E8002D]"
                            : "text-[#8899a6] hover:text-white"
                        }`}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {label} Winners
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {(ageTab === "oldest" ? oldestWinners : youngestWinners).length > 0 ? (
                      (ageTab === "oldest" ? oldestWinners : youngestWinners).map((entry, idx) => (
                        <Link
                          key={`${entry.driverId}_${entry.raceId}`}
                          to={`/drivers/${entry.driver.id}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: team.colorCode || "#E8002D",
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E8002D";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {idx + 1}
                            </span>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            <div style={{ fontFamily: "var(--font-display)" }}>
                              <span className="text-[11px] font-semibold text-white">{entry.driver.givenName} </span>
                              <span className="text-[13px] font-black uppercase text-white leading-tight">{entry.driver.familyName}</span>
                            </div>
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <div className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{Math.floor(entry.age)} yrs</div>
                            <div className="text-[9px] text-[#8899a6]">{entry.race.name} ({entry.race.season})</div>
                          </div>

                          {entry.driver.imageUrlEven && (
                            <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                              <img src={entry.driver.imageUrlEven} alt={entry.driver.familyName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </Link>
                      ))
                    ) : (
                      <p className="text-sm text-[#8899a6] py-6 text-center">No win data available for age analysis.</p>
                    )}
                  </div>
                </>
              );
            })()}
          </section>

          {/* === Driver Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Driver Records
            </h2>
            {/* Tab bar */}
            <div className="flex border-b border-white/5 mb-4">
              {recordTabs.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setDriverRecordTab(key)}
                  className={`px-4 py-2 text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer ${
                    driverRecordTab === key
                      ? "text-white border-b-2 border-[#E8002D]"
                      : "text-[#8899a6] hover:text-white"
                  }`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Ranking list */}
            <div>
              {(() => {
                const data = rankingData[driverRecordTab];
                const filtered = data.filter(([, s]) => {
                  if (driverRecordTab === "wins") return s.wins > 0;
                  if (driverRecordTab === "podiums") return s.podiums > 0;
                  if (driverRecordTab === "poles") return s.poles > 0;
                  return s.points > 0;
                });
                if (filtered.length === 0) {
                  return (
                    <p className="text-sm text-[#8899a6] py-6 text-center">
                      No driver has recorded {driverRecordTab === "poles" ? "a" : ""} {driverRecordTab.slice(0, -1)} 
                      {driverRecordTab === "points" ? "" : driverRecordTab === "poles" ? "e" : ""} 
                      {driverRecordTab !== "points" && driverRecordTab !== "poles" ? "s" : ""} 
                      {" "}for this team yet.
                    </p>
                  );
                }
                return (
                  <div className="space-y-2">
                    {filtered.slice(0, 10).map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      const statValue = stats[driverRecordTab];
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="group flex items-center gap-3 relative overflow-hidden"
                          style={{
                            height: "68px",
                            backgroundColor: "#1E1E2A",
                            border: "1px solid #38383F",
                            borderLeftWidth: "4px",
                            borderLeftColor: team.colorCode || "#E8002D",
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E8002D";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = "#38383F";
                            (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D";
                          }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "52px" }}>
                            <span className="text-xl font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {idx + 1}
                            </span>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            {dr ? (
                              <>
                                <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                                  #{dr.permanentNumber} &middot; {dr.code}
                                </span>
                                <div style={{ fontFamily: "var(--font-display)" }}>
                                  <span className="text-[11px] font-semibold text-white">{dr.givenName} </span>
                                  <span className="text-[13px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                </div>
                              </>
                            ) : (
                              <span className="text-sm text-gray-500">{driverId}</span>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{statValue}</span>
                          </div>

                          {dr?.imageUrlEven && (
                            <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                              <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </section>

          {/* === Team Pairings === */}
          <section className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <Users className="w-4 h-4 text-[#8899a6]" />
              Team Pairings
            </h2>
            {pairingEntries.filter(([, data]) => data.drivers.length >= 2).length > 0 ? (
              <>
                {/* Greatest Driver Pairings (top 5) */}
                <div className="mb-5">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-bold mb-2 block">Greatest Driver Pairings</span>
                  <div className="space-y-2">
                    {getGreatestPairings().map(([season, data]) => (
                      <div key={season} className="flex items-center gap-3 relative overflow-hidden py-2 px-3" style={{ backgroundColor: "#1E1E2A", border: "1px solid #38383F", borderLeft: "4px solid #E8002D" }}>
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-widest block text-white" style={{ fontFamily: "var(--font-display)" }}>{getPairingLabel(data.drivers)}</span>
                          <span className="text-[9px] text-[#8899a6]">{season} season</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-display font-black text-sm text-white">{data.points}</span>
                          <span className="text-[9px] text-[#8899a6] ml-1">pts</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Most Successful Pairing */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                    <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Most Successful Pairing</span>
                    {mostSuccessfulPairing ? (
                      <>
                        <span className="text-[10px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{getPairingLabel(mostSuccessfulPairing[1].drivers)}</span>
                        <span className="text-[9px] text-[#E8002D] font-bold mt-1">{mostSuccessfulPairing[1].points} pts · {mostSuccessfulPairing[0]}</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#8899a6]">--</span>
                    )}
                  </div>

                  <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                    <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Highest Combined Wins</span>
                    {highestWinsSeason ? (
                      <>
                        <span className="text-[10px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{getPairingLabel(highestWinsSeason[1].drivers)}</span>
                        <span className="text-[9px] text-[#E8002D] font-bold mt-1">{highestWinsSeason[1].wins} wins · {highestWinsSeason[0]}</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#8899a6]">--</span>
                    )}
                  </div>

                  <div className="p-3 bg-black/40 border border-white/5 flex flex-col">
                    <span className="text-[8px] text-[#8899a6] uppercase tracking-widest leading-none mb-1">Highest Combined Podiums</span>
                    {highestPodiumsSeason ? (
                      <>
                        <span className="text-[10px] font-bold text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>{getPairingLabel(highestPodiumsSeason[1].drivers)}</span>
                        <span className="text-[9px] text-[#E8002D] font-bold mt-1">{highestPodiumsSeason[1].podiums} podiums · {highestPodiumsSeason[0]}</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#8899a6]">--</span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[#8899a6] text-xs text-center py-6">No pairing data available for this team.</p>
            )}
          </section>

          {/* === Greatest & Hall of Fame === */}
          <section className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <Trophy className="w-4 h-4 text-[#8899a6]" />
              Greatest & Hall of Fame
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Greatest Drivers */}
              <div>
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-bold mb-2 block">Greatest Drivers for Team</span>
                <div className="space-y-2">
                  {greatestDrivers.length > 0 ? (
                    greatestDrivers.map(([did, stats], idx) => {
                      const dr = driverMap.get(did);
                      return (
                        <div key={did} className="flex items-center gap-2 relative overflow-hidden py-2 px-3" style={{ backgroundColor: "#1E1E2A", border: "1px solid #38383F", borderLeft: "4px solid", borderLeftColor: idx === 0 ? "#E8002D" : "#38383F" }}>
                          <span className="text-[9px] font-black text-[#8899a6] w-4 shrink-0">#{idx + 1}</span>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-widest block text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName || did}
                            </span>
                            <span className="text-[8px] text-[#8899a6]">{stats.wins} wins · {stats.podiums} podiums · {stats.poles} poles</span>
                          </div>
                          <span className="font-display font-black text-sm text-white">{stats.points}</span>
                          <span className="text-[8px] text-[#8899a6] ml-0.5">pts</span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-[#8899a6] text-xs text-center py-4">No data available.</p>
                  )}
                </div>
              </div>

              {/* Hall of Fame */}
              <div>
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-bold mb-2 block">Hall of Fame Drivers</span>
                <div className="space-y-2">
                  {hofDrivers.length > 0 ? (
                    hofDrivers.map(([did, stats]) => {
                      const dr = driverMap.get(did);
                      const titles = dr?.championships || 0;
                      return (
                        <div key={did} className="flex items-center gap-2 relative overflow-hidden py-2 px-3" style={{ backgroundColor: "#1E1E2A", border: "1px solid #38383F", borderLeft: "4px solid #E8C800" }}>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-widest block text-white" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName || did}
                            </span>
                            <span className="text-[8px] text-[#8899a6]">{titles} title{titles !== 1 ? "s" : ""} · {stats.wins} wins</span>
                          </div>
                          <span className="font-display font-black text-sm text-[#E8C800]">{stats.points}</span>
                          <span className="text-[8px] text-[#8899a6] ml-0.5">pts</span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-[#8899a6] text-xs text-center py-4">No championship-winning drivers for this team.</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* === Race Results (Diary / Journal) === */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                <Calendar className="w-4 h-4 text-[#8899a6]" />
                Race Results
              </h2>
              {resultYears.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Season:</span>
                  <select
                    value={selectedResultYear}
                    onChange={(e) => setSelectedResultYear(Number(e.target.value))}
                    className="bg-[#1A1C23] border border-white/5 text-white text-xs px-2.5 py-1.5 focus:outline-none focus:border-[#E8002D] cursor-pointer appearance-none"
                  >
                    {resultYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {filteredResults.length > 0 ? (
              <div className="space-y-2">
                {[...filteredResults]
                  .sort((a, b) => {
                    const ra = races.find((r) => r.id === a.raceId);
                    const rb = races.find((r) => r.id === b.raceId);
                    return (ra?.round || 0) - (rb?.round || 0);
                  })
                  .map((res) => {
                    const relatedRace = races.find((r) => r.id === res.raceId);
                    return (
                      <div
                        key={res.id}
                        className="flex items-center gap-4 px-3 py-2.5 hover:bg-white/[0.03] transition-colors border-b border-white/5 last:border-b-0"
                      >
                        {/* Round badge */}
                        <div className="w-10 shrink-0 text-center">
                          <span className="text-xs text-[#8899a6] font-mono">R{relatedRace?.round || "?"}</span>
                        </div>
                        {/* Race name + driver */}
                        <div className="flex-1 min-w-0">
                          {relatedRace ? (
                            <Link
                              to={`/races/${relatedRace.id}`}
                              className="text-sm font-medium hover:text-[#E8002D] transition-colors"
                            >
                              {relatedRace.name}
                            </Link>
                          ) : (
                            <span className="text-sm text-[#8899a6]">Unknown Race</span>
                          )}
                          <div className="text-[10px] text-[#8899a6] mt-0.5">
                            {(() => {
                              const d = allDrivers.find(drv => drv.id === res.driverId);
                              return d ? (
                                <Link to={`/drivers/${d.id}`} className="hover:text-[#E8002D] transition-colors">
                                  {d.code}
                                </Link>
                              ) : res.driverId;
                            })()}
                          </div>
                        </div>
                        {/* Grid */}
                        <div className="w-10 shrink-0 text-center">
                          <span className="text-xs text-[#8899a6]">P{res.grid}</span>
                        </div>
                        {/* Position */}
                        <div className="w-10 shrink-0 text-center">
                          <span
                            className={`text-xs font-bold ${
                              res.position === 1
                                ? "text-yellow-500"
                                : res.position <= 3
                                ? "text-white"
                                : "text-[#8899a6]"
                            }`}
                          >
                            P{res.position}
                          </span>
                        </div>
                        {/* Points */}
                        <div className="w-12 shrink-0 text-right">
                          <span className="text-xs font-semibold text-[#E8002D]">+{res.points}</span>
                        </div>
                        {/* Status */}
                        {res.status && res.status !== "Finished" && (
                          <div className="w-16 shrink-0 text-right hidden md:block">
                            <span className="text-[10px] text-[#8899a6] uppercase tracking-wider">{res.status}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-sm text-[#8899a6]">No results logged for this season.</p>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
}
