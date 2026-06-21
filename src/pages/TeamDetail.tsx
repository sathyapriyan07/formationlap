import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor, Driver, RaceResult, Race, SprintResult } from "../types";
import { getConstructorDriverIds } from "../lib/teamLinks";
import { RefreshCw, AlertTriangle, ArrowLeft, Calendar, Trophy } from "lucide-react";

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

  const polePositions = results.filter((result) => Number(result.grid) === 1).length;
  const totalPoints = results.reduce((sum, r) => sum + r.points, 0) + teamSprintResults.reduce((sum, s) => sum + s.points, 0);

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

  // --- Team Analytics ---
  const allRaceIds = new Set(results.map(r => r.raceId));
  const totalRacesEntered = allRaceIds.size;
  const totalWins = results.filter(r => r.position === 1).length;
  const teamDominanceIndex = totalRacesEntered > 0 ? (totalWins / totalRacesEntered) * 100 : 0;

  const driverPoints: Record<string, number> = {};
  for (const r of results) {
    driverPoints[r.driverId] = (driverPoints[r.driverId] || 0) + r.points;
  }
  for (const s of teamSprintResults) {
    driverPoints[s.driverId] = (driverPoints[s.driverId] || 0) + s.points;
  }
  const sortedDriversByPoints = Object.entries(driverPoints).sort(([, a], [, b]) => b - a);
  const topDriverPoints = sortedDriversByPoints.length > 0 ? sortedDriversByPoints[0][1] : 0;
  const topDriverContribution = totalPoints > 0 ? (topDriverPoints / totalPoints) * 100 : 0;
  const top3DriverPoints = sortedDriversByPoints.slice(0, 3).reduce((sum, [, pts]) => sum + pts, 0);
  const top3DriverContribution = totalPoints > 0 ? (top3DriverPoints / totalPoints) * 100 : 0;

  const seasonPoints: Record<number, { points: number; driverPoints: Record<string, number>; wins: number }> = {};
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (season === undefined) continue;
    if (!seasonPoints[season]) seasonPoints[season] = { points: 0, driverPoints: {}, wins: 0 };
    seasonPoints[season].points += r.points;
    seasonPoints[season].wins += r.position === 1 ? 1 : 0;
    seasonPoints[season].driverPoints[r.driverId] = (seasonPoints[season].driverPoints[r.driverId] || 0) + r.points;
  }
  for (const s of teamSprintResults) {
    const race = races.find(r => r.id === s.raceId);
    if (!race) continue;
    const season = race.season;
    if (!seasonPoints[season]) seasonPoints[season] = { points: 0, driverPoints: {}, wins: 0 };
    seasonPoints[season].points += s.points;
    seasonPoints[season].driverPoints[s.driverId] = (seasonPoints[season].driverPoints[s.driverId] || 0) + s.points;
  }

  const sortedSeasons = Object.entries(seasonPoints).sort(([, a], [, b]) => b.points - a.points);
  const bestSeasonEntry = sortedSeasons.length > 0 ? { season: Number(sortedSeasons[0][0]), points: sortedSeasons[0][1].points, wins: sortedSeasons[0][1].wins } : null;

  let bestPairing: { season: number; driver1Name: string; driver2Name: string; points: number } | null = null;
  for (const [seasonStr, data] of Object.entries(seasonPoints)) {
    const season = Number(seasonStr);
    const sorted = Object.entries(data.driverPoints).sort(([, a], [, b]) => b - a);
    if (sorted.length >= 2) {
      const combined = sorted[0][1] + sorted[1][1];
      if (!bestPairing || combined > bestPairing.points) {
        const d1 = driverMap.get(sorted[0][0]);
        const d2 = driverMap.get(sorted[1][0]);
        bestPairing = {
          season,
          driver1Name: d1 ? `${d1.givenName} ${d1.familyName}` : sorted[0][0],
          driver2Name: d2 ? `${d2.givenName} ${d2.familyName}` : sorted[1][0],
          points: combined,
        };
      }
    }
  }

  const decadeData: Record<string, { points: number; wins: number }> = {};
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (season === undefined) continue;
    const decade = `${Math.floor(season / 10) * 10}s`;
    if (!decadeData[decade]) decadeData[decade] = { points: 0, wins: 0 };
    decadeData[decade].points += r.points;
    if (r.position === 1) decadeData[decade].wins += 1;
  }
  for (const s of teamSprintResults) {
    const race = races.find(r => r.id === s.raceId);
    if (!race) continue;
    const decade = `${Math.floor(race.season / 10) * 10}s`;
    if (!decadeData[decade]) decadeData[decade] = { points: 0, wins: 0 };
    decadeData[decade].points += s.points;
  }
  const bestDecadeEntry = Object.entries(decadeData).sort(([, a], [, b]) => b.points - a.points)[0] || null;
  const mostSuccessfulEra = bestDecadeEntry ? { label: bestDecadeEntry[0], wins: bestDecadeEntry[1].wins, points: bestDecadeEntry[1].points } : null;

  return (
    <div className="bg-[#14181C] min-h-screen text-white">
      {/* === Backdrop Header === */}
      <div className="relative h-[40vh] md:h-[45vh] overflow-hidden">
        {team.bannerUrl || team.imageUrl ? (
          <img
            src={team.bannerUrl || team.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#14181C] via-[#14181C]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14181C] via-transparent to-transparent" />
      </div>

      {/* === Poster + Title (overlaps backdrop) === */}
      <div className="max-w-[1300px] mx-auto px-6 -mt-40 relative z-10">
        <div className="flex gap-8 items-end">
          {/* Poster — team logo */}
          <div className="w-36 md:w-48 shrink-0">
            <img
              src={team.logoUrl || team.imageUrl}
              alt={`${team.name} logo`}
              referrerPolicy="no-referrer"
              className="w-full object-contain"
            />
          </div>

          {/* Title + Quick Stats */}
          <div className="pb-2 md:pb-4 min-w-0">
            <Link
              to="/teams"
              className="inline-flex items-center gap-1 text-[11px] text-[#8899a6] hover:text-white transition-colors mb-2 uppercase tracking-wider"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Teams</span>
            </Link>
            <h1 className="text-2xl md:text-4xl font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>
              {team.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-sm text-[#8899a6]">
              <span>{team.nationality}</span>
              <span className="w-1 h-1 rounded-full bg-[#8899a6]" />
              <span>P{team.position} in standings</span>
              {(team.championships > 0 || team.wins > 0 || totalPoints > 0) && (
                <span className="w-1 h-1 rounded-full bg-[#8899a6]" />
              )}
              {team.championships > 0 && <span>{team.championships} title{team.championships !== 1 ? "s" : ""}</span>}
            </div>
            {/* Stat chips */}
            <div className="flex flex-wrap gap-4 mt-4">
              <div>
                <span className="text-xl md:text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{team.wins}</span>
                <span className="text-[11px] text-[#8899a6] ml-1 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Wins</span>
              </div>
              <div>
                <span className="text-xl md:text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{totalPoints}</span>
                <span className="text-[11px] text-[#8899a6] ml-1 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Pts</span>
              </div>
              <div>
                <span className="text-xl md:text-2xl font-bold" style={{ fontFamily: "var(--font-display)" }}>{polePositions}</span>
                <span className="text-[11px] text-[#8899a6] ml-1 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>Poles</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* === Main Two-Column Content === */}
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

          {/* === Team Analytics === */}
          <section className="border border-white/5 bg-[#1A1C23] p-6">
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <Trophy className="w-4 h-4 text-[#8899a6]" />
              Team Analytics
            </h2>
            <div className="space-y-2">
              {/* Team Dominance Index */}
              <div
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
                  <Trophy className="w-5 h-5 text-[#E8002D]" />
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    Team Dominance Index
                  </span>
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="text-[11px] text-[#8899a6]">{totalWins} win{totalWins !== 1 ? "s" : ""} in {totalRacesEntered} race{totalRacesEntered !== 1 ? "s" : ""}</span>
                  </div>
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{teamDominanceIndex.toFixed(1)}%</span>
                </div>
              </div>

              {/* Top Driver Contribution */}
              <div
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
                <div className="relative z-10 flex-1 min-w-0 pl-4 pr-3">
                  {(() => {
                    const topDriver = sortedDriversByPoints[0] ? driverMap.get(sortedDriversByPoints[0][0]) : null;
                    return (
                      <>
                        <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                          Top Driver Contribution
                        </span>
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="text-[11px] font-semibold text-white">{topDriver?.givenName || "—"} </span>
                          <span className="text-[13px] font-black uppercase text-white leading-tight">{topDriver?.familyName || ""}</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{topDriverContribution.toFixed(1)}%</span>
                  <span className="text-[9px] text-[#8899a6] ml-1">{topDriverPoints} pts</span>
                </div>
                {(() => {
                  const topDriver = sortedDriversByPoints[0] ? driverMap.get(sortedDriversByPoints[0][0]) : null;
                  return topDriver?.imageUrlEven ? (
                    <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "48px", height: "68px" }}>
                      <img src={topDriver.imageUrlEven} alt={topDriver.familyName} className="w-full h-full object-cover object-top" />
                    </div>
                  ) : null;
                })()}
              </div>

              {/* Points Distribution */}
              <div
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
                  <Trophy className="w-5 h-5 text-[#8899a6]" />
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    Points Distribution
                  </span>
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="text-[11px] text-[#8899a6]">Top 3 drivers share of {totalPoints} pts</span>
                  </div>
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{top3DriverContribution.toFixed(1)}%</span>
                </div>
              </div>

              {/* Best Driver Pairing */}
              <div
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
                  <Trophy className="w-5 h-5 text-[#8899a6]" />
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    Best Driver Pairing
                  </span>
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="text-[11px] font-semibold text-white">{bestPairing ? `${bestPairing.driver1Name} & ${bestPairing.driver2Name}` : "—"}</span>
                  </div>
                  {bestPairing && (
                    <span className="text-[9px] text-[#8899a6]">{bestPairing.season} season</span>
                  )}
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{bestPairing ? `${bestPairing.points} pts` : "—"}</span>
                </div>
              </div>

              {/* Best Season Ever */}
              <div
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
                  <Trophy className="w-5 h-5 text-yellow-500" />
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    Best Season Ever
                  </span>
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="text-[11px] font-semibold text-white">{bestSeasonEntry ? bestSeasonEntry.season : "—"}</span>
                  </div>
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{bestSeasonEntry ? `${bestSeasonEntry.points} pts` : "—"}</span>
                  <span className="text-[9px] text-[#8899a6] ml-1">{bestSeasonEntry ? `${bestSeasonEntry.wins} win${bestSeasonEntry.wins !== 1 ? "s" : ""}` : ""}</span>
                </div>
              </div>

              {/* Most Successful Era */}
              <div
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
                  <Trophy className="w-5 h-5 text-[#8899a6]" />
                </div>
                <div className="relative z-10 flex-1 min-w-0 pr-3">
                  <span className="text-[9px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    Most Successful Era
                  </span>
                  <div style={{ fontFamily: "var(--font-display)" }}>
                    <span className="text-[13px] font-black uppercase text-white leading-tight">{mostSuccessfulEra ? mostSuccessfulEra.label : "—"}</span>
                  </div>
                </div>
                <div className="relative z-10 shrink-0 pr-4 text-right">
                  <span className="font-display font-black text-sm" style={{ color: team.colorCode || "#E8002D" }}>{mostSuccessfulEra ? `${mostSuccessfulEra.points} pts` : "—"}</span>
                  <span className="text-[9px] text-[#8899a6] ml-1">{mostSuccessfulEra ? `${mostSuccessfulEra.wins} win${mostSuccessfulEra.wins !== 1 ? "s" : ""}` : ""}</span>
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
