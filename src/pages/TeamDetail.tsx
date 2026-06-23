import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor, Driver, RaceResult, Race, SprintResult } from "../types";
import { getConstructorDriverIds } from "../lib/teamLinks";
import { RefreshCw, AlertTriangle, ArrowLeft, Calendar, Trophy, Users, Flag, Zap, Award, Star } from "lucide-react";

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
  const [totalDriverTitles, setTotalDriverTitles] = useState(0);
  const [selectedSeason, setSelectedSeason] = useState<number>(0);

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

          const raceSeason = new Map(loadedRaces.map((r) => [r.id, r.season]));
          const teamSeasons = [...new Set(loadedResults.map((r) => raceSeason.get(r.raceId)).filter((s): s is number => s != null))].sort((a, b) => b - a);
          const currentSeason = teamSeasons[0];
          const currentSeasonDrivers = new Set<string>();
          if (currentSeason) {
            for (const r of loadedResults) {
              if (raceSeason.get(r.raceId) === currentSeason) {
                currentSeasonDrivers.add(r.driverId);
              }
            }
          }
          const activeDriverIds = currentSeasonDrivers.size > 0
            ? [...currentSeasonDrivers]
            : getConstructorDriverIds(loadedTeam.id, loadedAllResults, loadedRaces);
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
          setSelectedSeason(seasons[0]);
        }

        // Driver titles won while driving for this team
        const raceSeason = new Map(loadedRaces.map((r) => [r.id, r.season]));
        const allYearResults = [...loadedAllResults, ...loadedSprints];
        const driverSeasons: Record<number, Record<string, number>> = {};
        for (const r of allYearResults) {
          const s = raceSeason.get(r.raceId);
          if (s == null) continue;
          if (!driverSeasons[s]) driverSeasons[s] = {};
          driverSeasons[s][r.driverId] = (driverSeasons[s][r.driverId] || 0) + r.points;
        }
        const teamDriverSeasons: Record<number, string[]> = {};
        for (const r of loadedResults) {
          const s = raceSeason.get(r.raceId);
          if (s == null) continue;
          if (!teamDriverSeasons[s]) teamDriverSeasons[s] = [];
          if (!teamDriverSeasons[s].includes(r.driverId)) teamDriverSeasons[s].push(r.driverId);
        }
        let titles = 0;
        for (const s of Object.keys(driverSeasons).map(Number)) {
          const entries = Object.entries(driverSeasons[s]);
          if (entries.length === 0) continue;
          entries.sort(([, a], [, b]) => b - a);
          const championId = entries[0][0];
          if (teamDriverSeasons[s]?.includes(championId)) titles += 1;
        }
        setTotalDriverTitles(titles);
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

  // Pole age analysis
  const teamPoles = results.filter((r) => Number(r.grid) === 1);
  const polesWithAge = teamPoles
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

  const oldestPoles = [...polesWithAge].sort((a, b) => b.age - a.age).slice(0, 5);
  const youngestPoles = [...polesWithAge].sort((a, b) => a.age - b.age).slice(0, 5);
  const yearRaceIds = new Set(races.filter((r) => r.season === selectedResultYear).map((r) => r.id));
  const filteredResults = results.filter((r) => yearRaceIds.has(r.raceId));
  const filteredSprintResults = teamSprintResults.filter((s) => yearRaceIds.has(s.raceId));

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

  // Season performance data
  const seasonPerfData: Record<number, {
    points: number;
    wins: number;
    poles: number;
    podiums: number;
    dnfs: number;
    dnss: number;
    driverWins: Record<string, number>;
    driverPoles: Record<string, number>;
    driverPodiums: Record<string, number>;
    driverDNFs: Record<string, number>;
  }> = {};
  for (const r of results) {
    const season = raceSeasonMap.get(r.raceId);
    if (season === undefined) continue;
    if (!seasonPerfData[season]) seasonPerfData[season] = { points: 0, wins: 0, poles: 0, podiums: 0, dnfs: 0, dnss: 0, driverWins: {}, driverPoles: {}, driverPodiums: {}, driverDNFs: {} };
    const s = seasonPerfData[season];
    s.points += r.points;
    if (r.position === 1) { s.wins += 1; s.driverWins[r.driverId] = (s.driverWins[r.driverId] || 0) + 1; }
    if (Number(r.grid) === 1) { s.poles += 1; s.driverPoles[r.driverId] = (s.driverPoles[r.driverId] || 0) + 1; }
    if (r.position >= 1 && r.position <= 3) { s.podiums += 1; s.driverPodiums[r.driverId] = (s.driverPodiums[r.driverId] || 0) + 1; }
    if (r.position === 999 || r.positionText === "DNF" || r.positionText === "R") { s.dnfs += 1; s.driverDNFs[r.driverId] = (s.driverDNFs[r.driverId] || 0) + 1; }
    if (r.positionText === "DNS") s.dnss += 1;
  }
  for (const s of sprintResults) {
    const race = races.find(r => r.id === s.raceId);
    if (!race) continue;
    const season = race.season;
    if (!seasonPerfData[season]) seasonPerfData[season] = { points: 0, wins: 0, poles: 0, podiums: 0, dnfs: 0, dnss: 0, driverWins: {}, driverPoles: {}, driverPodiums: {}, driverDNFs: {} };
    if (s.position === 1) { seasonPerfData[season].wins += 1; }
    if (s.position >= 1 && s.position <= 3) { seasonPerfData[season].podiums += 1; }
    seasonPerfData[season].points += s.points;
  }
  const seasonPerfEntries = Object.entries(seasonPerfData).sort(([a], [b]) => Number(b) - Number(a));
  const currentSeasonPerf = selectedSeason ? seasonPerfData[selectedSeason] : null;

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

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* === Team Snapshot === */}
      <div className="max-w-[1300px] mx-auto px-6 mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Championships</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{team.championships}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Wins</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{teamWins.length}</span>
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
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Driver Titles</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{totalDriverTitles}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Points</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{totalPoints}</span>
          </div>
        </div>
      </div>

      {/* === Team Timeline === */}
      {(() => {
        const allSeasons: number[] = [];
        for (const r of results) {
          const s = raceSeasonMap.get(r.raceId);
          if (s != null && !allSeasons.includes(s)) allSeasons.push(s);
        }
        allSeasons.sort((a, b) => a - b);
        if (allSeasons.length === 0) return null;

        const debutSeason = allSeasons[0];
        const latestSeason = allSeasons[allSeasons.length - 1];
        const firstWinSeason = results.filter((r) => r.position === 1).reduce((earliest, r) => {
          const s = raceSeasonMap.get(r.raceId);
          return s != null && (earliest === 0 || s < earliest) ? s : earliest;
        }, 0);
        const firstPoleSeason = results.filter((r) => Number(r.grid) === 1).reduce((earliest, r) => {
          const s = raceSeasonMap.get(r.raceId);
          return s != null && (earliest === 0 || s < earliest) ? s : earliest;
        }, 0);

        // Find most successful season (most wins)
        const seasonWinCount = new Map<number, number>();
        for (const r of results) {
          if (r.position !== 1) continue;
          const s = raceSeasonMap.get(r.raceId);
          if (s == null) continue;
          seasonWinCount.set(s, (seasonWinCount.get(s) || 0) + 1);
        }
        const peakSeason = [...seasonWinCount.entries()].sort(([, a], [, b]) => b - a)[0]?.[0] || 0;

        // Driver eras: find top drivers by wins and their season range
        const driverWins = new Map<string, { wins: number; seasons: number[] }>();
        for (const r of results) {
          if (r.position !== 1) continue;
          const s = raceSeasonMap.get(r.raceId);
          if (s == null) continue;
          if (!driverWins.has(r.driverId)) driverWins.set(r.driverId, { wins: 0, seasons: [] });
          const entry = driverWins.get(r.driverId)!;
          entry.wins += 1;
          if (!entry.seasons.includes(s)) entry.seasons.push(s);
        }
        const topDrivers = [...driverWins.entries()].sort(([, a], [, b]) => b.wins - a.wins).slice(0, 3);

        const milestones: { year: number; label: string; icon: string; driverId?: string }[] = [];

        milestones.push({ year: debutSeason, label: "First Season", icon: "debut" });
        if (firstWinSeason > 0 && firstWinSeason !== debutSeason) {
          milestones.push({ year: firstWinSeason, label: "First Win", icon: "win" });
        }
        if (firstPoleSeason > 0 && firstPoleSeason !== debutSeason && firstPoleSeason !== firstWinSeason) {
          milestones.push({ year: firstPoleSeason, label: "First Pole", icon: "pole" });
        }
        if (peakSeason > 0 && peakSeason !== debutSeason && peakSeason !== firstWinSeason) {
          milestones.push({ year: peakSeason, label: "Peak Season", icon: "peak" });
        }
        for (const [did, data] of topDrivers) {
          const dr = driverMap.get(did);
          if (!dr || data.wins < 3) continue;
          const sorted = [...data.seasons].sort((a, b) => a - b);
          const midSeason = sorted[Math.floor(sorted.length / 2)];
          if (!milestones.some((m) => m.year === midSeason && m.driverId === did)) {
            milestones.push({ year: midSeason, label: `${dr.familyName} Era`, icon: "era", driverId: did });
          }
        }
        if (latestSeason > debutSeason && !milestones.some((m) => m.year === latestSeason)) {
          milestones.push({ year: latestSeason, label: "Present", icon: "present" });
        }

        milestones.sort((a, b) => a.year - b.year);

        const renderIcon = (icon: string) => {
          switch (icon) {
            case "debut": return <Flag size={14} className="text-[#8899a6]" />;
            case "win": return <Trophy size={14} className="text-[#FFD700]" />;
            case "pole": return <Zap size={14} className="text-[#A855F7]" />;
            case "peak": return <Award size={14} className="text-[#E8002D]" />;
            case "era": return <Star size={14} className="text-[#FFD700]" />;
            case "present": return <Calendar size={14} className="text-[#22C55E]" />;
            default: return null;
          }
        };

        return (
          <div className="max-w-[1300px] mx-auto px-6 mt-8">
            <div className="border border-white/5 bg-[#1A1C23] p-5 overflow-hidden">
              <h3 className="font-display font-bold text-sm uppercase text-[#8899a6] tracking-wider mb-5 pb-2 border-b border-white/5 flex items-center gap-2">
                <Calendar size={14} className="text-[#E8002D]" />
                Team Timeline
              </h3>
              <div className="overflow-x-auto pb-2">
                <div className="flex items-center gap-0 min-w-max">
                  {milestones.map((m, idx) => {
                    const isLast = idx === milestones.length - 1;
                    const dr = m.driverId ? driverMap.get(m.driverId) : null;
                    const drColor = dr ? (driverMap.get(m.driverId!)?.id ? team.colorCode : "#E8002D") : team.colorCode || "#E8002D";
                    return (
                      <div key={`${m.year}-${m.label}`} className="flex items-center">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-14 h-14 rounded-full flex items-center justify-center border-2 shrink-0"
                            style={{
                              borderColor: m.icon === "debut" ? "#8899a6" : m.icon === "win" ? "#FFD700" : m.icon === "pole" ? "#A855F7" : m.icon === "peak" ? "#E8002D" : drColor,
                              backgroundColor: `${drColor}15`,
                            }}
                          >
                            {renderIcon(m.icon)}
                          </div>
                          <span className="text-[10px] font-black text-white mt-1.5 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {m.year}
                          </span>
                          <span className="text-[8px] text-[#8899a6] uppercase tracking-wider font-semibold mt-0.5 max-w-[72px] text-center leading-tight">
                            {m.label}
                          </span>
                        </div>
                        {!isLast && (
                          <div className="w-8 h-px bg-gradient-to-r from-white/20 to-white/5 mx-1 mt-[-24px]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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
                <span className="font-semibold">{teamWins.length}</span>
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

          {/* === Team Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Team Records
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Youngest Winner */}
              <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Youngest Winner</span>
                {youngestWinners[0] ? (
                  <>
                    <div className="flex items-end flex-1">
                      <div className="min-w-0">
                        <Link to={`/drivers/${youngestWinners[0].driver.id}`} className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                          {youngestWinners[0].driver.familyName.toUpperCase()}
                        </Link>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{Math.floor(youngestWinners[0].age)} yrs</span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                      {youngestWinners[0].driver.imageUrlEven ? (
                        <img src={youngestWinners[0].driver.imageUrlEven} alt={youngestWinners[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : youngestWinners[0].driver.imageUrl ? (
                        <img src={youngestWinners[0].driver.imageUrl} alt={youngestWinners[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                      <span className="w-px h-3 bg-white/10" />
                      <Link to={`/races/${youngestWinners[0].raceId}`} className="hover:text-white transition-colors">{youngestWinners[0].race.name}</Link>
                      <span className="text-[10px]">({youngestWinners[0].race.season})</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[#8899a6] text-xs py-2">No data</p>
                )}
              </div>

              {/* Oldest Winner */}
              <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Oldest Winner</span>
                {oldestWinners[0] ? (
                  <>
                    <div className="flex items-end flex-1">
                      <div className="min-w-0">
                        <Link to={`/drivers/${oldestWinners[0].driver.id}`} className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                          {oldestWinners[0].driver.familyName.toUpperCase()}
                        </Link>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{Math.floor(oldestWinners[0].age)} yrs</span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                      {oldestWinners[0].driver.imageUrlEven ? (
                        <img src={oldestWinners[0].driver.imageUrlEven} alt={oldestWinners[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : oldestWinners[0].driver.imageUrl ? (
                        <img src={oldestWinners[0].driver.imageUrl} alt={oldestWinners[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                      <span className="w-px h-3 bg-white/10" />
                      <Link to={`/races/${oldestWinners[0].raceId}`} className="hover:text-white transition-colors">{oldestWinners[0].race.name}</Link>
                      <span className="text-[10px]">({oldestWinners[0].race.season})</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[#8899a6] text-xs py-2">No data</p>
                )}
              </div>

              {/* Youngest Pole */}
              <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Youngest Pole</span>
                {youngestPoles[0] ? (
                  <>
                    <div className="flex items-end flex-1">
                      <div className="min-w-0">
                        <Link to={`/drivers/${youngestPoles[0].driver.id}`} className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                          {youngestPoles[0].driver.familyName.toUpperCase()}
                        </Link>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{Math.floor(youngestPoles[0].age)} yrs</span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                      {youngestPoles[0].driver.imageUrlEven ? (
                        <img src={youngestPoles[0].driver.imageUrlEven} alt={youngestPoles[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : youngestPoles[0].driver.imageUrl ? (
                        <img src={youngestPoles[0].driver.imageUrl} alt={youngestPoles[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                      <span className="w-px h-3 bg-white/10" />
                      <Link to={`/races/${youngestPoles[0].raceId}`} className="hover:text-white transition-colors">{youngestPoles[0].race.name}</Link>
                      <span className="text-[10px]">({youngestPoles[0].race.season})</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[#8899a6] text-xs py-2">No data</p>
                )}
              </div>

              {/* Oldest Pole */}
              <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Oldest Pole</span>
                {oldestPoles[0] ? (
                  <>
                    <div className="flex items-end flex-1">
                      <div className="min-w-0">
                        <Link to={`/drivers/${oldestPoles[0].driver.id}`} className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                          {oldestPoles[0].driver.familyName.toUpperCase()}
                        </Link>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{Math.floor(oldestPoles[0].age)} yrs</span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                      {oldestPoles[0].driver.imageUrlEven ? (
                        <img src={oldestPoles[0].driver.imageUrlEven} alt={oldestPoles[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : oldestPoles[0].driver.imageUrl ? (
                        <img src={oldestPoles[0].driver.imageUrl} alt={oldestPoles[0].driver.familyName} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                      <span className="w-px h-3 bg-white/10" />
                      <Link to={`/races/${oldestPoles[0].raceId}`} className="hover:text-white transition-colors">{oldestPoles[0].race.name}</Link>
                      <span className="text-[10px]">({oldestPoles[0].race.season})</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[#8899a6] text-xs py-2">No data</p>
                )}
              </div>
            </div>
          </section>

          {/* === Driver Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Record Holders
            </h2>

            {/* Record Holders grid — top 1 from each category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
              {([
                { label: "Most Wins", data: winsRanking, key: "wins" as const },
                { label: "Most Podiums", data: podiumsRanking, key: "podiums" as const },
                { label: "Most Poles", data: polesRanking, key: "poles" as const },
                { label: "Most Points", data: pointsRanking, key: "points" as const },
              ] as const).map(({ label, data, key: statKey }) => {
                const top = data.filter(([, s]) => s[statKey] > 0)[0];
                if (!top) return null;
                const [driverId, stats] = top;
                const dr = driverMap.get(driverId);
                return (
                  <Link
                    key={statKey}
                    to={`/drivers/${driverId}`}
                    className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden"
                  >
                    <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">{label}</span>
                    <div className="flex items-end flex-1">
                      <div className="min-w-0">
                        <span className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                          {dr?.familyName?.toUpperCase() || driverId}
                        </span>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                          {stats[statKey]}
                        </span>
                      </div>
                    </div>
                    <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                      {dr?.imageUrlEven ? (
                        <img src={dr.imageUrlEven} alt={dr?.familyName || driverId} className="w-full h-full object-cover object-top" />
                      ) : dr?.imageUrl ? (
                        <img src={dr.imageUrl} alt={dr?.familyName || driverId} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* All categories visible simultaneously */}
            {([
              { title: "Most Wins", data: winsRanking, key: "wins" as const },
              { title: "Most Podiums", data: podiumsRanking, key: "podiums" as const },
              { title: "Most Poles", data: polesRanking, key: "poles" as const },
              { title: "Most Points", data: pointsRanking, key: "points" as const },
            ] as const).map(({ title, data, key: statKey }) => {
              const filtered = data.filter(([, s]) => s[statKey] > 0).slice(0, 5);
              if (filtered.length === 0) return null;
              return (
                <div key={statKey} className="mb-6 last:mb-0">
                  <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                    {title}
                  </h3>
                  <div className="space-y-1.5">
                    {filtered.map(([driverId, stats], idx) => {
                      const dr = driverMap.get(driverId);
                      const statValue = stats[statKey];
                      return (
                        <Link
                          key={driverId}
                          to={`/drivers/${driverId}`}
                          className="group flex items-center gap-3 relative overflow-hidden transition-colors hover:bg-white/[0.03]"
                          style={{ height: "56px", backgroundColor: "#1E1E2A", border: "1px solid #38383F", borderLeftWidth: "4px", borderLeftColor: team.colorCode || "#E8002D" }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = team.colorCode || "#E8002D"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#38383F"; (e.currentTarget as HTMLElement).style.borderLeftColor = team.colorCode || "#E8002D"; }}
                        >
                          <div className="absolute inset-0 opacity-[0.06] transition-opacity group-hover:opacity-[0.1]" style={{ backgroundColor: team.colorCode || "#E8002D" }} />

                          <div className="relative z-10 shrink-0 flex items-center justify-center" style={{ width: "44px" }}>
                            <span className="text-lg font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                              {idx + 1}
                            </span>
                          </div>

                          <div className="relative z-10 flex-1 min-w-0 pr-3">
                            {dr ? (
                              <>
                                <span className="text-[8px] font-bold uppercase tracking-widest block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>
                                  #{dr.permanentNumber} &middot; {dr.code}
                                </span>
                                <div style={{ fontFamily: "var(--font-display)" }}>
                                  <span className="text-[12px] font-black uppercase text-white leading-tight">{dr.familyName}</span>
                                </div>
                              </>
                            ) : (
                              <span className="text-sm text-gray-500">{driverId}</span>
                            )}
                          </div>

                          <div className="relative z-10 shrink-0 pr-4 text-right">
                            <span className="font-display font-black text-base" style={{ color: team.colorCode || "#E8002D" }}>{statValue}</span>
                          </div>

                          {dr?.imageUrlEven && (
                            <div className="relative z-10 shrink-0 self-end overflow-hidden" style={{ width: "40px", height: "56px" }}>
                              <img src={dr.imageUrlEven} alt={dr.familyName} className="w-full h-full object-cover object-top" />
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {/* === Team Pairings === */}
          <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
            <Users className="w-4 h-4 text-[#8899a6]" />
            Team Pairings
          </h2>
          {pairingEntries.filter(([, data]) => data.drivers.length >= 2).length > 0 ? (
            <>
              <div className="mb-6">
                <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-bold mb-3 block">Greatest Driver Pairings</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {getGreatestPairings().map(([season, data]) => {
                    const d1 = driverMap.get(data.drivers[0]);
                    const d2 = driverMap.get(data.drivers[1]);
                    return (
                      <div key={season} className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                        <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">{season} season</span>
                        <div className="flex items-end flex-1">
                          <div className="min-w-0">
                            <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                              <span className="group-hover:text-[#E8002D] transition-colors">{d1?.familyName?.toUpperCase() || data.drivers[0]}</span>
                              <span className="text-[#8899a6]"> + </span>
                              <span className="group-hover:text-[#E8002D] transition-colors">{d2?.familyName?.toUpperCase() || data.drivers[1]}</span>
                            </p>
                            <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{data.points} pts</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                          {data.wins > 0 && (
                            <span className="text-white font-bold">{data.wins} {data.wins === 1 ? "win" : "wins"}</span>
                          )}
                          {data.podiums > 0 && (
                            <>
                              <span className="w-px h-3 bg-white/10" />
                              <span className="text-white font-bold">{data.podiums} {data.podiums === 1 ? "podium" : "podiums"}</span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Most Successful Pairing</span>
                  {mostSuccessfulPairing ? (
                    <>
                      <div className="flex items-end flex-1">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {(() => {
                              const d1 = driverMap.get(mostSuccessfulPairing[1].drivers[0]);
                              const d2 = driverMap.get(mostSuccessfulPairing[1].drivers[1]);
                              return `${d1?.familyName?.toUpperCase() || mostSuccessfulPairing[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || mostSuccessfulPairing[1].drivers[1]}`;
                            })()}
                          </p>
                          <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{mostSuccessfulPairing[1].points} pts</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                        <span>Season {mostSuccessfulPairing[0]}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[#8899a6] text-xs py-2">No data</p>
                  )}
                </div>

                <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Highest Combined Wins</span>
                  {highestWinsSeason ? (
                    <>
                      <div className="flex items-end flex-1">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {(() => {
                              const d1 = driverMap.get(highestWinsSeason[1].drivers[0]);
                              const d2 = driverMap.get(highestWinsSeason[1].drivers[1]);
                              return `${d1?.familyName?.toUpperCase() || highestWinsSeason[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || highestWinsSeason[1].drivers[1]}`;
                            })()}
                          </p>
                          <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{highestWinsSeason[1].wins} {highestWinsSeason[1].wins === 1 ? "win" : "wins"}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                        <span>Season {highestWinsSeason[0]}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[#8899a6] text-xs py-2">No data</p>
                  )}
                </div>

                <div className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden">
                  <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">Highest Combined Podiums</span>
                  {highestPodiumsSeason ? (
                    <>
                      <div className="flex items-end flex-1">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {(() => {
                              const d1 = driverMap.get(highestPodiumsSeason[1].drivers[0]);
                              const d2 = driverMap.get(highestPodiumsSeason[1].drivers[1]);
                              return `${d1?.familyName?.toUpperCase() || highestPodiumsSeason[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || highestPodiumsSeason[1].drivers[1]}`;
                            })()}
                          </p>
                          <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{highestPodiumsSeason[1].podiums} {highestPodiumsSeason[1].podiums === 1 ? "podium" : "podiums"}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#8899a6] mt-3">
                        <span>Season {highestPodiumsSeason[0]}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[#8899a6] text-xs py-2">No data</p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="text-[#8899a6] text-xs text-center py-6">No pairing data available for this team.</p>
          )}

          {/* === Team Hall of Fame === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <Trophy className="w-4 h-4 text-[#8899a6]" />
              Team Hall of Fame
            </h2>
            {(() => {
              const merged = new Map<string, { wins: number; podiums: number; poles: number; points: number; championships: number }>();
              for (const [did, stats] of greatestDrivers) {
                merged.set(did, { ...stats, championships: driverMap.get(did)?.championships || 0 });
              }
              for (const [did, stats] of hofDrivers) {
                if (merged.has(did)) {
                  const existing = merged.get(did)!;
                  existing.championships = driverMap.get(did)?.championships || 0;
                } else {
                  merged.set(did, { ...stats, championships: driverMap.get(did)?.championships || 0 });
                }
              }
              const allLegends = [...merged.entries()].sort(([, a], [, b]) => b.points - a.points).slice(0, 6);
              if (allLegends.length === 0) {
                return <p className="text-[#8899a6] text-xs text-center py-6">No hall of fame data available for this team.</p>;
              }
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allLegends.map(([did, stats], idx) => {
                    const dr = driverMap.get(did);
                    return (
                      <Link
                        key={did}
                        to={`/drivers/${did}`}
                        className="group p-4 border border-white/5 bg-[#1A1C23] hover:border-white/20 transition-colors flex flex-col relative overflow-hidden"
                      >
                        <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">#{idx + 1}</span>
                        <div className="flex items-end flex-1">
                          <div className="min-w-0">
                            <span className="text-sm font-black text-white leading-tight group-hover:text-[#E8002D] transition-colors block" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName?.toUpperCase() || did}
                            </span>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
                              <span className="font-black text-sm" style={{ color: team.colorCode || "#E8002D", fontFamily: "var(--font-display)" }}>{stats.championships}</span>
                              <span className="text-[8px] text-[#8899a6] uppercase tracking-widest">Titles</span>
                              <span className="w-px h-3 bg-white/10" />
                              <span className="font-black text-sm text-white" style={{ fontFamily: "var(--font-display)" }}>{stats.wins}</span>
                              <span className="text-[8px] text-[#8899a6] uppercase tracking-widest">Wins</span>
                              <span className="w-px h-3 bg-white/10" />
                              <span className="font-black text-sm text-white" style={{ fontFamily: "var(--font-display)" }}>{stats.points}</span>
                              <span className="text-[8px] text-[#8899a6] uppercase tracking-widest">Pts</span>
                            </div>
                          </div>
                        </div>
                        <div className="absolute bottom-0 right-0 overflow-hidden" style={{ height: "100px" }}>
                          {dr?.imageUrlEven ? (
                            <img src={dr.imageUrlEven} alt={dr?.familyName || did} className="w-full h-full object-cover object-top" />
                          ) : dr?.imageUrl ? (
                            <img src={dr.imageUrl} alt={dr?.familyName || did} className="w-full h-full object-cover object-top" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs bg-[#111820]">?</div>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              );
            })()}
          </section>

          {/* === Season Performance === */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                <Zap className="w-4 h-4 text-[#8899a6]" />
                Season Performance
              </h2>
              {seasonPerfEntries.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#8899a6]" style={{ fontFamily: "var(--font-display)" }}>Season:</span>
                  <select
                    value={selectedSeason}
                    onChange={(e) => setSelectedSeason(Number(e.target.value))}
                    className="bg-[#1A1C23] border border-white/5 text-white text-xs px-2.5 py-1.5 focus:outline-none focus:border-[#E8002D] cursor-pointer appearance-none"
                  >
                    {seasonPerfEntries.map(([s]) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {currentSeasonPerf ? (
              <div className="space-y-6">
                {/* Season summary table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody>
                      {[
                        ["Points", currentSeasonPerf.points],
                        ["Wins", currentSeasonPerf.wins],
                        ["Poles", currentSeasonPerf.poles],
                        ["Podiums", currentSeasonPerf.podiums],
                        ["DNFs", currentSeasonPerf.dnfs],
                        ["DNS", currentSeasonPerf.dnss],
                      ].map(([label, value]) => (
                        <tr key={label as string} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                          <td className="py-2.5 px-3 text-[11px] text-[#8899a6] uppercase tracking-wider font-semibold">{label as string}</td>
                          <td className="py-2.5 px-3 text-right text-sm font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Driver leaders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: "Most Wins", data: currentSeasonPerf.driverWins, color: "#FFD700" },
                    { label: "Most Poles", data: currentSeasonPerf.driverPoles, color: "#E8002D" },
                    { label: "Most Podiums", data: currentSeasonPerf.driverPodiums, color: "#00FF87" },
                    { label: "Most DNFs", data: currentSeasonPerf.driverDNFs, color: "#FF4444" },
                  ].map(({ label, data, color }) => {
                    const entries = Object.entries(data).sort(([, a], [, b]) => b - a);
                    if (entries.length === 0) return null;
                    const [topDriverId, topCount] = entries[0];
                    const dr = driverMap.get(topDriverId);
                    return (
                      <div key={label} className="p-4 border border-white/5 bg-[#1A1C23] flex flex-col">
                        <span className="text-[9px] text-[#8899a6] uppercase tracking-widest font-semibold mb-2">{label}</span>
                        <Link to={`/drivers/${topDriverId}`} className="flex items-center gap-2 group">
                          <span className="text-lg font-black" style={{ color, fontFamily: "var(--font-display)" }}>{topCount}</span>
                          <span className="text-[12px] font-bold uppercase text-white group-hover:text-[#E8002D] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                            {dr?.familyName || topDriverId}
                          </span>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-[#8899a6] text-xs text-center py-6">No season data available.</p>
            )}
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

            {filteredResults.length > 0 || filteredSprintResults.length > 0 ? (
              <div className="space-y-2">
                {(() => {
                  const allEntries: ({ type: "race" } & RaceResult)[] = filteredResults.map((r) => ({ ...r, type: "race" as const }));
                  const sprintEntries: ({ type: "sprint" } & SprintResult)[] = filteredSprintResults.map((s) => ({ ...s, type: "sprint" as const }));
                  const merged = [...allEntries, ...sprintEntries].sort((a, b) => {
                    const ra = races.find((r) => r.id === a.raceId);
                    const rb = races.find((r) => r.id === b.raceId);
                    if ((ra?.round || 0) !== (rb?.round || 0)) return (ra?.round || 0) - (rb?.round || 0);
                    return a.type === "sprint" ? 1 : -1;
                  });
                  return merged.map((res) => {
                    const relatedRace = races.find((r) => r.id === res.raceId);
                    const isSprint = res.type === "sprint";
                    return (
                      <div
                        key={res.id}
                        className={`flex items-center gap-4 px-3 py-2.5 hover:bg-white/[0.03] transition-colors border-b border-white/5 last:border-b-0 ${isSprint ? "bg-white/[0.01]" : ""}`}
                      >
                        {/* Round badge */}
                        <div className="w-10 shrink-0 text-center">
                          <span className="text-xs text-[#8899a6] font-mono">R{relatedRace?.round || "?"}</span>
                        </div>
                        {/* Sprint tag */}
                        {isSprint && (
                          <div className="w-12 shrink-0">
                            <span className="text-[9px] font-bold uppercase tracking-widest text-[#A855F7] bg-[#A855F7]/10 px-1.5 py-0.5">Sprint</span>
                          </div>
                        )}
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
                          <span className={`text-xs font-semibold ${isSprint ? "text-[#A855F7]" : "text-[#E8002D]"}`}>+{res.points}</span>
                        </div>
                        {/* Status */}
                        {res.status && res.status !== "Finished" && (
                          <div className="w-16 shrink-0 text-right hidden md:block">
                            <span className="text-[10px] text-[#8899a6] uppercase tracking-wider">{res.status}</span>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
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
