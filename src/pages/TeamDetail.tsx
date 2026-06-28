import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { db } from "../lib/db";
import { Constructor, Driver, RaceResult, Race, SprintResult } from "../types";
import { getConstructorDriverIds } from "../lib/teamLinks";
import { RefreshCw, AlertTriangle, ArrowLeft, Calendar, Trophy, Users, Flag, Zap, Award, Star, Activity } from "lucide-react";
import SearchableSelect from "../components/SearchableSelect";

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
  const navigate = useNavigate();
  const [goatTab, setGoatTab] = useState<"overview" | "goat" | "form">("overview");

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
      <div className="min-h-screen bg-black flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#E10600] " />
        <p className="text-xs text-[#A1A1AA] uppercase tracking-widest" style={{ fontFamily: "var(--font-display)" }}>Loading team data...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-black text-white pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto text-center py-16">
          <AlertTriangle className="w-12 h-12 text-[#E10600] mx-auto mb-4" />
          <h1 className="font-bold text-xl mb-2" style={{ fontFamily: "var(--font-display)" }}>Team Not Found</h1>
          <p className="text-[#A1A1AA] text-sm mb-6">This constructor could not be found in the database.</p>
          <Link to="/teams" className="inline-block bg-[#E10600] text-white text-xs font-bold px-6 py-3 uppercase tracking-wider" style={{ fontFamily: "var(--font-display)" }}>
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
    <div className="bg-black min-h-screen text-white">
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
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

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
                  className="inline-flex items-center gap-1 text-[10px] text-[#A1A1AA] hover:text-white transition-colors mb-2 uppercase tracking-wider"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Teams</span>
                </Link>
                <p className="text-[10px] uppercase tracking-widest text-[#A1A1AA] font-semibold mb-1" style={{ fontFamily: "var(--font-display)" }}>
                  Team Identity
                </p>
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black leading-none" style={{ fontFamily: "var(--font-display)" }}>
                  {team.name}
                </h1>
                <p className="text-sm text-[#A1A1AA] mt-2 font-semibold">{teamYearsActive}</p>

              </div>
            </div>
          </div>
        </div>
      </div>

      {/* === Team Snapshot === */}
      <div className="max-w-[1300px] mx-auto px-6 mt-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Championships</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{team.championships}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Wins</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{teamWins.length}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Podiums</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{teamPodiums}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Poles</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{polePositions}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Driver Titles</span>
            <span className="text-3xl md:text-4xl font-black text-white leading-none" style={{ fontFamily: "var(--font-display)" }}>{totalDriverTitles}</span>
          </div>
          <div className="p-4 border border-white/5 bg-[#111111] flex flex-col items-center text-center">
            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">Points</span>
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
            case "debut": return <Flag size={14} className="text-[#A1A1AA]" />;
            case "win": return <Trophy size={14} className="text-[#FFD700]" />;
            case "pole": return <Zap size={14} className="text-[#A855F7]" />;
            case "peak": return <Award size={14} className="text-[#E10600]" />;
            case "era": return <Star size={14} className="text-[#FFD700]" />;
            case "present": return <Calendar size={14} className="text-[#22C55E]" />;
            default: return null;
          }
        };

        return (
          <div className="max-w-[1300px] mx-auto px-6 mt-8">
            <div className="border border-white/5 bg-[#111111] p-5 overflow-hidden">
              <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-5 pb-2 border-b border-white/5 flex items-center gap-2">
                <Calendar size={14} className="text-[#E10600]" />
                Team Timeline
              </h3>
              <div className="overflow-x-auto pb-2">
                <div className="flex items-center gap-0 min-w-max">
                  {milestones.map((m, idx) => {
                    const isLast = idx === milestones.length - 1;
                    const dr = m.driverId ? driverMap.get(m.driverId) : null;
                    const drColor = dr ? (driverMap.get(m.driverId!)?.id ? team.colorCode : "#E10600") : team.colorCode || "#E10600";
                    return (
                      <div key={`${m.year}-${m.label}`} className="flex items-center">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-14 h-14 rounded-full flex items-center justify-center border-2 shrink-0"
                            style={{
                              borderColor: m.icon === "debut" ? "#A1A1AA" : m.icon === "win" ? "#FFD700" : m.icon === "pole" ? "#A855F7" : m.icon === "peak" ? "#E10600" : drColor,
                              backgroundColor: `${drColor}15`,
                            }}
                          >
                            {renderIcon(m.icon)}
                          </div>
                          <span className="text-[10px] font-black text-white mt-1.5 leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                            {m.year}
                          </span>
                          <span className="text-[8px] text-[#A1A1AA] uppercase tracking-wider font-semibold mt-0.5 max-w-[72px] text-center leading-tight">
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
            <h3 className="text-[#A1A1AA] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>About</h3>
            <p className="text-sm leading-relaxed text-gray-300">
              {team.biography}
            </p>
          </div>

          {/* Details */}
          <div>
            <h3 className="text-[#A1A1AA] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>Details</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Nationality</span>
                <span className="text-right">
                  {team.nationalityImageUrl && <img src={team.nationalityImageUrl} alt="" className="w-5 h-4 object-contain inline-block align-middle mr-1" />}
                  {team.nationality}
                </span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Championships</span>
                <span className="font-semibold">{team.championships}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Standings Position</span>
                <span className="font-semibold">P{team.position || "—"}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">Grand Prix Wins</span>
                <span className="font-semibold">{teamWins.length}</span>
              </div>
              <div className="border-b border-white/5" />
              <div className="flex justify-between">
                <span className="text-[#A1A1AA]">All-Time Points</span>
                <span className="font-semibold">{totalPoints}</span>
              </div>
            </div>
          </div>

          {/* Team color accent */}
          <div>
            <h3 className="text-[#A1A1AA] text-xs uppercase tracking-wider font-semibold mb-3" style={{ fontFamily: "var(--font-display)" }}>Team Color</h3>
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

          {/* Tab Dropdown */}
          <div className="mb-8">
            <SearchableSelect
              value={goatTab}
              onChange={(v) => setGoatTab(v as typeof goatTab)}
              options={[
                { value: "overview", label: "Overview" },
                { value: "goat", label: "Constructor GOAT Score" },
                { value: "form", label: "Team Form" },
              ]}
            />
          </div>

          {goatTab === "overview" ? (
            <>

          {/* === Active Drivers (Cast) === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              Active Drivers
              <span className="text-[#A1A1AA] font-normal text-xs">({drivers.length})</span>
            </h2>
            {drivers.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {drivers.map((dr) => (
                  <Link
                    key={dr.id}
                    to={`/drivers/${dr.id}`}
                    className="group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                    style={{
                      backgroundColor: "#2A2B33",
                      aspectRatio: "1.4 / 1",
                      border: "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(8px)",
                      WebkitBackdropFilter: "blur(8px)",
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-4px)";
                      el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                      el.style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.boxShadow = "none";
                      el.style.borderColor = "rgba(255,255,255,0.06)";
                    }}
                  >
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage: `
                            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                          `,
                        }}
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      <div className="max-w-[60%]">
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="block text-xs md:text-sm font-semibold text-white leading-tight truncate">
                            {dr.givenName}
                          </span>
                          <span className="block text-sm md:text-base lg:text-lg font-black uppercase text-white leading-tight truncate">
                            {dr.familyName}
                          </span>
                        </div>
                      </div>
                      {dr.permanentNumber && (
                        <div>
                          <span
                            className="font-black leading-none"
                            style={{
                              fontSize: "clamp(28px, 4vw, 40px)",
                              opacity: 0.9,
                              color: "#FFFFFF",
                              fontFamily: "'JetBrains Mono', monospace",
                            }}
                          >
                            {dr.permanentNumber}
                          </span>
                        </div>
                      )}
                    </div>
                    <div
                      className="absolute bottom-0 right-0 h-full z-10 pointer-events-none"
                      style={{ width: "55%" }}
                    >
                      <img
                        src={dr.poleImageUrl || dr.imageUrl || dr.imageUrlEven || dr.imageUrlOdd || ""}
                        alt={dr.familyName}
                        className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                        style={{
                          objectFit: "contain",
                          objectPosition: "right bottom",
                        }}
                        loading="lazy"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#A1A1AA]">No active drivers found for this team.</p>
            )}
          </section>

          {/* === Previous Drivers === */}
          {previousDrivers.length > 0 && (
            <section>
              <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                Previous Drivers
                <span className="text-[#A1A1AA] font-normal text-xs">({previousDrivers.length})</span>
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {previousDrivers.map((dr) => (
                  <Link
                    key={dr.id}
                    to={`/drivers/${dr.id}`}
                    className="group relative block rounded-[20px] overflow-hidden transition-all duration-250"
                    style={{
                      backgroundColor: "#2A2B33",
                      aspectRatio: "1.4 / 1",
                      border: "1px solid rgba(255,255,255,0.06)",
                      backdropFilter: "blur(8px)",
                      WebkitBackdropFilter: "blur(8px)",
                      opacity: 0.55,
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(-4px)";
                      el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                      el.style.borderColor = "rgba(255,255,255,0.15)";
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.transform = "translateY(0)";
                      el.style.boxShadow = "none";
                      el.style.borderColor = "rgba(255,255,255,0.06)";
                    }}
                  >
                    <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage: `
                            repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                            repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                          `,
                        }}
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full p-4 lg:p-5">
                      <div className="max-w-[60%]">
                        <div style={{ fontFamily: "var(--font-display)" }}>
                          <span className="block text-xs md:text-sm font-semibold text-white leading-tight truncate">
                            {dr.givenName}
                          </span>
                          <span className="block text-sm md:text-base lg:text-lg font-black uppercase text-white leading-tight truncate">
                            {dr.familyName}
                          </span>
                        </div>
                      </div>
                      {dr.permanentNumber && (
                        <div>
                          <span
                            className="font-black leading-none"
                            style={{
                              fontSize: "clamp(28px, 4vw, 40px)",
                              opacity: 0.9,
                              color: "#FFFFFF",
                              fontFamily: "'JetBrains Mono', monospace",
                            }}
                          >
                            {dr.permanentNumber}
                          </span>
                        </div>
                      )}
                    </div>
                    <div
                      className="absolute bottom-0 right-0 h-full z-10 pointer-events-none"
                      style={{ width: "55%" }}
                    >
                      <img
                        src={dr.poleImageUrl || dr.imageUrl || dr.imageUrlEven || dr.imageUrlOdd || ""}
                        alt={dr.familyName}
                        className="h-full w-full transition-transform duration-250 group-hover:scale-105"
                        style={{
                          objectFit: "contain",
                          objectPosition: "right bottom",
                          filter: "grayscale(0.6)",
                        }}
                        loading="lazy"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* === Team Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Team Records
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { label: "Youngest Winner", data: youngestWinners[0] },
                { label: "Oldest Winner", data: oldestWinners[0] },
                { label: "Youngest Pole", data: youngestPoles[0] },
                { label: "Oldest Pole", data: oldestPoles[0] },
              ] as const).map(({ label, data }) => (
                <div
                  key={label}
                  className="group relative rounded-[20px] overflow-hidden transition-all duration-250 p-5"
                  style={{
                    backgroundColor: "#2A2B33",
                    border: "1px solid rgba(255,255,255,0.06)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(-4px)";
                    el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                    el.style.borderColor = "rgba(255,255,255,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(0)";
                    el.style.boxShadow = "none";
                    el.style.borderColor = "rgba(255,255,255,0.06)";
                  }}
                >
                  <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        backgroundImage: `
                          repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                          repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                        `,
                      }}
                    />
                  </div>
                  <div className="relative z-10">
                    <p className="text-[9px] font-bold uppercase tracking-widest mb-3" style={{ color: "#A1A1AA", fontFamily: "var(--font-display)" }}>{label}</p>
                    {data ? (
                      <>
                        <div className="flex items-center gap-2 mb-2">
                          {data.driver.nationalityImageUrl && (
                            <img src={data.driver.nationalityImageUrl} alt={data.driver.nationality} className="w-4 h-3 object-contain" />
                          )}
                          <span onClick={() => navigate(`/drivers/${data.driver.id}`)} className="text-sm font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors cursor-pointer" style={{ fontFamily: "var(--font-display)" }}>{data.driver.familyName}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-black tabular-nums" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{Math.floor(data.age)} yrs</span>
                          <span className="text-[#A1A1AA]">·</span>
                          <Link to={`/races/${data.raceId}`} className="text-[#A1A1AA] hover:text-white transition-colors">{data.race.name}</Link>
                          <span className="text-[#A1A1AA]">·</span>
                          <span className="text-[#A1A1AA] tabular-nums">{data.race.season}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[#71717A]">No data</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* === Driver Records === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4" style={{ fontFamily: "var(--font-display)" }}>
              Record Holders
            </h2>

            <div className="overflow-x-auto border border-white/5 bg-[#111111]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                    <th className="py-1.5 px-2 text-left">Category</th>
                    <th className="py-1.5 px-2 text-left">Driver</th>
                    <th className="py-1.5 px-2 text-right">Count</th>
                  </tr>
                </thead>
                <tbody>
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
                      <tr key={statKey} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                        <td className="py-1.5 px-2 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>{label}</td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-2">
                            {dr?.nationalityImageUrl && (
                              <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />
                            )}
                            <span onClick={() => navigate(`/drivers/${driverId}`)} className="text-[11px] font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors cursor-pointer" style={{ fontFamily: "var(--font-display)" }}>
                              {dr?.familyName || driverId}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right text-xs font-black tabular-nums" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{stats[statKey]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Per-category top 5 tables */}
            {([
              { title: "Most Wins", data: winsRanking, key: "wins" as const },
              { title: "Most Podiums", data: podiumsRanking, key: "podiums" as const },
              { title: "Most Poles", data: polesRanking, key: "poles" as const },
              { title: "Most Points", data: pointsRanking, key: "points" as const },
            ] as const).map(({ title, data, key: statKey }) => {
              const filtered = data.filter(([, s]) => s[statKey] > 0).slice(0, 5);
              if (filtered.length === 0) return null;
              return (
                <div key={statKey} className="mt-4 first:mt-0">
                  <h3 className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>
                    {title}
                  </h3>
                  <div className="overflow-x-auto border border-white/5 bg-[#111111]">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                          <th className="py-1.5 px-2 text-left">#</th>
                          <th className="py-1.5 px-2 text-left">Driver</th>
                          <th className="py-1.5 px-2 text-right">Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(([driverId, stats], idx) => {
                          const dr = driverMap.get(driverId);
                          const statValue = stats[statKey];
                          return (
                            <tr
                              key={driverId}
                              onClick={() => navigate(`/drivers/${driverId}`)}
                              className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                            >
                              <td className="py-1.5 px-2">
                                <span className="text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                              </td>
                              <td className="py-1.5 px-2">
                                <div className="flex items-center gap-2">
                                  {dr?.nationalityImageUrl && (
                                    <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />
                                  )}
                                  <span className="text-[11px] font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                    {dr?.familyName || driverId}
                                  </span>
                                </div>
                              </td>
                              <td className="py-1.5 px-2 text-right text-xs font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: team.colorCode || "#E10600" }}>{statValue}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </section>

          {/* === Team Pairings === */}
          <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
            <Users className="w-4 h-4 text-[#A1A1AA]" />
            Team Pairings
          </h2>
          {pairingEntries.filter(([, data]) => data.drivers.length >= 2).length > 0 ? (
            <>
              <div className="mb-6">
                <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-bold mb-3 block">Greatest Driver Pairings</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getGreatestPairings().map(([season, data]) => {
                    const d1 = driverMap.get(data.drivers[0]);
                    const d2 = driverMap.get(data.drivers[1]);
                    return (
                      <div
                        key={season}
                        className="group relative rounded-[20px] overflow-hidden transition-all duration-250 p-5"
                        style={{
                          backgroundColor: "#2A2B33",
                          border: "1px solid rgba(255,255,255,0.06)",
                          backdropFilter: "blur(8px)",
                          WebkitBackdropFilter: "blur(8px)",
                        }}
                        onMouseEnter={(e) => {
                          const el = e.currentTarget as HTMLElement;
                          el.style.transform = "translateY(-4px)";
                          el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                          el.style.borderColor = "rgba(255,255,255,0.15)";
                        }}
                        onMouseLeave={(e) => {
                          const el = e.currentTarget as HTMLElement;
                          el.style.transform = "translateY(0)";
                          el.style.boxShadow = "none";
                          el.style.borderColor = "rgba(255,255,255,0.06)";
                        }}
                      >
                        <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                          <div
                            className="absolute inset-0 opacity-30"
                            style={{
                              backgroundImage: `
                                repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                                repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                              `,
                            }}
                          />
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-end gap-3 mb-3">
                            <div className="flex-1 min-w-0">
                              <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold block">{season} season</span>
                              <p className="text-sm font-black text-white leading-tight mt-1" style={{ fontFamily: "var(--font-display)" }}>
                                <span className="group-hover:text-[#E10600] transition-colors">{d1?.familyName?.toUpperCase() || data.drivers[0]}</span>
                                <span className="text-[#A1A1AA]"> + </span>
                                <span className="group-hover:text-[#E10600] transition-colors">{d2?.familyName?.toUpperCase() || data.drivers[1]}</span>
                              </p>
                              <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{data.points} pts</span>
                            </div>
                            <div className="flex -space-x-3 shrink-0">
                              {d1?.imageUrl && (
                                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#2A2B33]" style={{ backgroundColor: "#1A1A22" }}>
                                  <img src={d1.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                                </div>
                              )}
                              {d2?.imageUrl && (
                                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#2A2B33]" style={{ backgroundColor: "#1A1A22" }}>
                                  <img src={d2.imageUrl} alt="" className="w-full h-full object-cover object-top" />
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-[#A1A1AA] mt-3">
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
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div
                  className="group relative rounded-[20px] overflow-hidden transition-all duration-250 p-5"
                  style={{
                    backgroundColor: "#2A2B33",
                    border: "1px solid rgba(255,255,255,0.06)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(-4px)";
                    el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                    el.style.borderColor = "rgba(255,255,255,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(0)";
                    el.style.boxShadow = "none";
                    el.style.borderColor = "rgba(255,255,255,0.06)";
                  }}
                >
                  <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        backgroundImage: `
                          repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                          repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                        `,
                      }}
                    />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2 block">Most Successful Pairing</span>
                    {mostSuccessfulPairing ? (
                      <>
                        <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                          {(() => {
                            const d1 = driverMap.get(mostSuccessfulPairing[1].drivers[0]);
                            const d2 = driverMap.get(mostSuccessfulPairing[1].drivers[1]);
                            return `${d1?.familyName?.toUpperCase() || mostSuccessfulPairing[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || mostSuccessfulPairing[1].drivers[1]}`;
                          })()}
                        </p>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{mostSuccessfulPairing[1].points} pts</span>
                        <div className="flex items-center gap-3 text-xs text-[#A1A1AA] mt-3">
                          <span>Season {mostSuccessfulPairing[0]}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-[#A1A1AA] text-xs py-2">No data</p>
                    )}
                  </div>
                </div>

                <div
                  className="group relative rounded-[20px] overflow-hidden transition-all duration-250 p-5"
                  style={{
                    backgroundColor: "#2A2B33",
                    border: "1px solid rgba(255,255,255,0.06)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(-4px)";
                    el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                    el.style.borderColor = "rgba(255,255,255,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(0)";
                    el.style.boxShadow = "none";
                    el.style.borderColor = "rgba(255,255,255,0.06)";
                  }}
                >
                  <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        backgroundImage: `
                          repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                          repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                        `,
                      }}
                    />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2 block">Highest Combined Wins</span>
                    {highestWinsSeason ? (
                      <>
                        <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                          {(() => {
                            const d1 = driverMap.get(highestWinsSeason[1].drivers[0]);
                            const d2 = driverMap.get(highestWinsSeason[1].drivers[1]);
                            return `${d1?.familyName?.toUpperCase() || highestWinsSeason[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || highestWinsSeason[1].drivers[1]}`;
                          })()}
                        </p>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{highestWinsSeason[1].wins} {highestWinsSeason[1].wins === 1 ? "win" : "wins"}</span>
                        <div className="flex items-center gap-3 text-xs text-[#A1A1AA] mt-3">
                          <span>Season {highestWinsSeason[0]}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-[#A1A1AA] text-xs py-2">No data</p>
                    )}
                  </div>
                </div>

                <div
                  className="group relative rounded-[20px] overflow-hidden transition-all duration-250 p-5"
                  style={{
                    backgroundColor: "#2A2B33",
                    border: "1px solid rgba(255,255,255,0.06)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(-4px)";
                    el.style.boxShadow = "0 12px 40px rgba(0,0,0,0.3)";
                    el.style.borderColor = "rgba(255,255,255,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = "translateY(0)";
                    el.style.boxShadow = "none";
                    el.style.borderColor = "rgba(255,255,255,0.06)";
                  }}
                >
                  <div className="absolute inset-0 rounded-[20px] overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        backgroundImage: `
                          repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px),
                          repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.015) 3px, rgba(255,255,255,0.015) 4px)
                        `,
                      }}
                    />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2 block">Highest Combined Podiums</span>
                    {highestPodiumsSeason ? (
                      <>
                        <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                          {(() => {
                            const d1 = driverMap.get(highestPodiumsSeason[1].drivers[0]);
                            const d2 = driverMap.get(highestPodiumsSeason[1].drivers[1]);
                            return `${d1?.familyName?.toUpperCase() || highestPodiumsSeason[1].drivers[0]} + ${d2?.familyName?.toUpperCase() || highestPodiumsSeason[1].drivers[1]}`;
                          })()}
                        </p>
                        <span className="text-lg font-black mt-0.5 block" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{highestPodiumsSeason[1].podiums} {highestPodiumsSeason[1].podiums === 1 ? "podium" : "podiums"}</span>
                        <div className="flex items-center gap-3 text-xs text-[#A1A1AA] mt-3">
                          <span>Season {highestPodiumsSeason[0]}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-[#A1A1AA] text-xs py-2">No data</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-[#A1A1AA] text-xs text-center py-6">No pairing data available for this team.</p>
          )}

          {/* === Team Hall of Fame === */}
          <section>
            <h2 className="text-base font-bold uppercase tracking-wider mb-4 flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
              <Trophy className="w-4 h-4 text-[#A1A1AA]" />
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
                return <p className="text-[#A1A1AA] text-xs text-center py-6">No hall of fame data available for this team.</p>;
              }
              return (
                <div className="overflow-x-auto border border-white/5 bg-[#111111]">
                  <table className="w-full text-xs min-w-[500px]">
                    <thead>
                      <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">#</th>
                        <th className="py-1.5 px-2 text-left">Driver</th>
                        <th className="py-1.5 px-2 text-right">Titles</th>
                        <th className="py-1.5 px-2 text-right">Wins</th>
                        <th className="py-1.5 px-2 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allLegends.map(([did, stats], idx) => {
                        const dr = driverMap.get(did);
                        return (
                          <tr
                            key={did}
                            onClick={() => navigate(`/drivers/${did}`)}
                            className="border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                          >
                            <td className="py-1.5 px-2">
                              <span className="text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{idx + 1}</span>
                            </td>
                            <td className="py-1.5 px-2">
                              <div className="flex items-center gap-2">
                                {dr?.nationalityImageUrl && (
                                  <img src={dr.nationalityImageUrl} alt={dr.nationality} className="w-3.5 h-auto rounded-[1px] opacity-80" />
                                )}
                                <span className="text-[11px] font-black uppercase tracking-widest text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {dr?.familyName || did}
                                </span>
                              </div>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-xs font-black tabular-nums" style={{ color: team.colorCode || "#E10600", fontFamily: "var(--font-display)" }}>{stats.championships}</span>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-xs font-black tabular-nums text-white" style={{ fontFamily: "var(--font-display)" }}>{stats.wins}</span>
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <span className="text-xs font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: team.colorCode || "#E10600" }}>{stats.points}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </section>

          {/* === Season Performance === */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                <Zap className="w-4 h-4 text-[#A1A1AA]" />
                Season Performance
              </h2>
              {seasonPerfEntries.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Season:</span>
                  <SearchableSelect
                    value={String(selectedSeason)}
                    onChange={(v) => setSelectedSeason(Number(v))}
                    options={seasonPerfEntries.map(([s]) => ({ value: String(s), label: String(s) }))}
                    className="w-28"
                  />
                </div>
              )}
            </div>

            {currentSeasonPerf ? (
              <div className="space-y-6">
                {/* Season summary table */}
                <div className="overflow-x-auto border border-white/5 bg-[#111111]">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                        <th className="py-1.5 px-2 text-left">Metric</th>
                        <th className="py-1.5 px-2 text-right">Value</th>
                      </tr>
                    </thead>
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
                          <td className="py-1.5 px-2 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>{label as string}</td>
                          <td className="py-1.5 px-2 text-right text-xs font-black text-white tabular-nums" style={{ fontFamily: "var(--font-display)" }}>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Driver leaders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: "Most Wins", data: currentSeasonPerf.driverWins, color: "#FFD700" },
                    { label: "Most Poles", data: currentSeasonPerf.driverPoles, color: "#E10600" },
                    { label: "Most Podiums", data: currentSeasonPerf.driverPodiums, color: "#00FF87" },
                    { label: "Most DNFs", data: currentSeasonPerf.driverDNFs, color: "#FF4444" },
                  ].map(({ label, data, color }) => {
                    const entries = Object.entries(data).sort(([, a], [, b]) => b - a);
                    if (entries.length === 0) return null;
                    const [topDriverId, topCount] = entries[0];
                    const dr = driverMap.get(topDriverId);
                    return (
                      <div key={label} className="p-4 border border-white/5 bg-[#111111] flex flex-col">
                        <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold mb-2">{label}</span>
                        <Link to={`/drivers/${topDriverId}`} className="flex items-center gap-2 group">
                          {dr?.imageUrlEven ? (
                            <img src={dr.imageUrlEven} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                          ) : dr?.imageUrl ? (
                            <img src={dr.imageUrl} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-[#111820] flex items-center justify-center text-[8px] text-[#A1A1AA] shrink-0 font-bold">{dr?.code?.[0] || '?'}</div>
                          )}
                          <span className="text-lg font-black" style={{ color, fontFamily: "var(--font-display)" }}>{topCount}</span>
                          <span className="text-[12px] font-bold uppercase text-white group-hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                            {dr?.familyName || topDriverId}
                          </span>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-[#A1A1AA] text-xs text-center py-6">No season data available.</p>
            )}
          </section>

          {/* === Race Results (Diary / Journal) === */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold uppercase tracking-wider flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}>
                <Calendar className="w-4 h-4 text-[#A1A1AA]" />
                Race Results
              </h2>
              {resultYears.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Season:</span>
                  <SearchableSelect
                    value={String(selectedResultYear)}
                    onChange={(v) => setSelectedResultYear(Number(v))}
                    options={resultYears.map((y) => ({ value: String(y), label: String(y) }))}
                    className="w-28"
                  />
                </div>
              )}
            </div>

            {filteredResults.length > 0 || filteredSprintResults.length > 0 ? (
              <div className="overflow-x-auto border border-white/5 bg-[#111111]">
                <table className="w-full text-xs min-w-[500px]">
                  <thead>
                    <tr className="border-b border-white/5 text-[9px] font-bold uppercase tracking-widest text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>
                      <th className="py-1.5 px-2 text-left">Pos</th>
                      <th className="py-1.5 px-2 text-center"></th>
                      <th className="py-1.5 px-2 text-left">Grand Prix</th>
                      <th className="py-1.5 px-2 text-center">Driver</th>
                      <th className="py-1.5 px-2 text-center">Grid</th>
                      <th className="py-1.5 px-2 text-right">Time / Status</th>
                      <th className="py-1.5 px-2 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody>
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
                        const posChange = res.grid > 0 && res.position < 999 ? res.grid - res.position : null;
                        const isWinner = res.position === 1;
                        const isPodium = res.position >= 1 && res.position <= 3;
                        const d = allDrivers.find(drv => drv.id === res.driverId);
                        const isFastestLap = res.type === "race" && Number((res as RaceResult).fastestLapRank) === 1;
                        
                        return (
                          <tr key={res.id} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                            {/* Pos */}
                            <td className="py-1.5 px-2">
                              <span className={`inline-block px-1.5 py-0.5 text-xs font-black tabular-nums ${
                                isWinner ? "bg-yellow-500/20 text-yellow-500 border border-yellow-500/10"
                                : isPodium ? "bg-white/10 text-white border border-transparent"
                                : "text-[#A1A1AA]"
                              }`} style={{ fontFamily: "var(--font-display)" }}>
                                {res.position < 999 ? res.positionText || res.position : res.positionText || "DNF"}
                              </span>
                            </td>
                            {/* Pos change */}
                            <td className="py-1.5 px-2 text-center">
                              {posChange !== null ? (
                                <span className={`text-[10px] font-bold ${posChange > 0 ? "text-green-500" : posChange < 0 ? "text-red-500" : "text-gray-500"}`}>
                                  {posChange > 0 ? `▲${posChange}` : posChange < 0 ? `▼${Math.abs(posChange)}` : "—"}
                                </span>
                              ) : (
                                <span className="text-[10px] text-[#A1A1AA]">—</span>
                              )}
                            </td>
                            {/* Grand Prix */}
                            <td className="py-1.5 px-2">
                              <div className="flex flex-col">
                                {relatedRace ? (
                                  <Link to={`/races/${relatedRace.id}`} className="text-[11px] font-bold text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                    {relatedRace.name}
                                  </Link>
                                ) : (
                                  <span className="text-[11px] text-[#A1A1AA]" style={{ fontFamily: "var(--font-display)" }}>Unknown Race</span>
                                )}
                                <div className="flex items-center gap-2 mt-0.5">
                                  {relatedRace?.round && (
                                    <span className="text-[9px] text-[#A1A1AA]">Round {relatedRace.round}</span>
                                  )}
                                  {isSprint && (
                                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#A855F7] bg-[#A855F7]/10 px-1 py-0.5 rounded-sm">Sprint</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            {/* Driver */}
                            <td className="py-1.5 px-2 text-center">
                              {d ? (
                                <Link to={`/drivers/${d.id}`} className="text-[10px] font-bold text-white hover:text-[#E10600] transition-colors" style={{ fontFamily: "var(--font-display)" }}>
                                  {d.code}
                                </Link>
                              ) : (
                                <span className="text-[10px] text-[#A1A1AA]">{res.driverId}</span>
                              )}
                            </td>
                            {/* Grid */}
                            <td className="py-1.5 px-2 text-center">
                              <span className="text-[10px] font-mono text-[#A1A1AA]">
                                {res.grid > 0 ? `P${res.grid}` : "Pit"}
                              </span>
                            </td>
                            {/* Time/Status */}
                            <td className="py-1.5 px-2 text-right">
                              <div className="flex flex-col items-end">
                                <span className="text-[10px] text-[#A1A1AA]">
                                  {res.status && res.status !== "Finished" ? res.status : res.type === "race" ? (res as RaceResult).time || "—" : (res as SprintResult).time || "—"}
                                </span>
                                {isFastestLap && (
                                  <span className="text-[9px] text-[#FFD700] font-bold flex items-center gap-0.5 mt-0.5">⚡ {(res as RaceResult).fastestLapTime}</span>
                                )}
                              </div>
                            </td>
                            {/* Pts */}
                            <td className="py-1.5 px-2 text-right">
                              <span className={`text-[11px] font-black tabular-nums ${isSprint ? "text-[#A855F7]" : "text-[#E10600]"}`} style={{ fontFamily: "var(--font-display)" }}>
                                {res.points > 0 ? `+${res.points}` : "0"}
                              </span>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-sm text-[#A1A1AA]">No results logged for this season.</p>
              </div>
            )}
          </section>

            </>
          ) : goatTab === "goat" ? (
            /* === Constructor GOAT Score === */
            <div className="space-y-8">
              {(() => {
                const titles = team.championships || 0;
                const driverChampions = totalDriverTitles;
                const wins = teamWins.length;
                const podiums = teamPodiums;
                const yearsActive = resultYears.length > 0 ? resultYears[resultYears.length - 1] - resultYears[0] + 1 : 1;
                const color = team.colorCode || "#E10600";

                const titleScore = Math.min(100, titles * 20);
                const winScore = Math.min(100, (wins / 250) * 100);
                const podiumScore = Math.min(100, (podiums / 850) * 100);
                const longevityScore = Math.min(100, (yearsActive / 75) * 100);
                const driverChampScore = Math.min(100, driverChampions * 12);

                const goatScore = Math.round(
                  titleScore * 0.30 + winScore * 0.25 + podiumScore * 0.15 + longevityScore * 0.10 + driverChampScore * 0.20
                );

                const metrics = [
                  { label: "Titles", value: titles, score: Math.round(titleScore), weight: "30%", color: "#FFD700" },
                  { label: "Wins", value: wins, score: Math.round(winScore), weight: "25%", color: "#22C55E" },
                  { label: "Podiums", value: podiums, score: Math.round(podiumScore), weight: "15%", color: "#3B82F6" },
                  { label: "Longevity", value: `${yearsActive} yrs`, score: Math.round(longevityScore), weight: "10%", color: "#A855F7" },
                  { label: "Driver Champions", value: driverChampions, score: Math.round(driverChampScore), weight: "20%", color: "#E10600" },
                ];

                const rankLabel =
                  goatScore >= 95 ? "All-Time Great" :
                  goatScore >= 85 ? "Legendary" :
                  goatScore >= 70 ? "Elite" :
                  goatScore >= 55 ? "Strong" :
                  goatScore >= 40 ? "Solid" :
                  goatScore >= 25 ? "Average" : "Developing";

                return (
                  <>
                    {/* GOAT Score Hero */}
                    <div className="border border-white/5 bg-[#111111] p-6 md:p-8 text-center">
                      <div className="inline-flex items-center justify-center w-28 h-28 rounded-full border-4 mb-4" style={{ borderColor: color }}>
                        <span className="text-4xl font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color }}>
                          {goatScore}
                        </span>
                      </div>
                      <p className="text-lg font-black uppercase tracking-wider text-white" style={{ fontFamily: "var(--font-display)" }}>
                        Constructor GOAT Score
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] uppercase tracking-widest mt-1 font-semibold">{rankLabel}</p>
                    </div>

                    {/* Metric Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {metrics.map((m) => (
                        <div key={m.label} className="border border-white/5 bg-[#111111] p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[9px] text-[#A1A1AA] uppercase tracking-widest font-semibold">{m.label}</span>
                            <span className="text-[9px] text-[#71717A] font-mono">Weight: {m.weight}</span>
                          </div>
                          <div className="flex items-baseline gap-2 mb-2">
                            <span className="text-2xl font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: m.color }}>{m.score}</span>
                            <span className="text-xs text-[#A1A1AA]">/ 100</span>
                          </div>
                          <div className="w-full h-2 bg-black/60 overflow-hidden">
                            <div className="h-full transition-all" style={{ width: `${m.score}%`, backgroundColor: m.color, opacity: 0.7 }} />
                          </div>
                          <p className="text-[10px] text-[#71717A] mt-2">
                            <span className="font-bold text-white">{m.value}</span> {m.label === "Longevity" ? "" : `total`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            /* === Team Form === */
            <div className="space-y-8">
              {(() => {
                const teamRaceIds = [...new Set(results.map((r) => r.raceId))];
                const teamRaces = races
                  .filter((r) => teamRaceIds.includes(r.id))
                  .sort((a, b) => a.season - b.season || a.round - b.round);
                const last5 = teamRaces.slice(-5);
                if (last5.length === 0) {
                  return <p className="text-sm text-[#A1A1AA] text-center py-8">No race data available.</p>;
                }
                const formData = last5.map((race) => {
                  const raceResults = results.filter((r) => r.raceId === race.id);
                  const bestPos = raceResults.length > 0 ? Math.min(...raceResults.map((r) => r.position > 0 && r.position < 999 ? r.position : 999)) : null;
                  const totalPts = raceResults.reduce((s, r) => s + r.points, 0);
                  return { race, bestPos, totalPts };
                });
                const maxPts = Math.max(...formData.map((d) => d.totalPts), 1);
                const color = team.colorCode || "#E10600";
                return (
                  <>
                    {/* Trend chart */}
                    <div className="border border-white/5 bg-[#111111] p-5 md:p-6">
                      <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                        <Activity className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                        Points Trend &mdash; Last {last5.length} Races
                      </h3>
                      <svg viewBox="0 0 500 200" className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
                        {/* Grid lines */}
                        {[0, 25, 50, 75, 100].map((pct) => {
                          const y = 180 - (pct / 100) * 160;
                          return (
                            <g key={pct}>
                              <line x1="40" y1={y} x2="480" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                              <text x="36" y={y + 3} textAnchor="end" fill="#71717A" fontSize="8" fontFamily="var(--font-display)">{Math.round((pct / 100) * maxPts)}</text>
                            </g>
                          );
                        })}
                        {/* Line + dots */}
                        {formData.map((d, i) => {
                          const x = 40 + (i / (formData.length - 1 || 1)) * 440;
                          const y = 180 - (d.totalPts / maxPts) * 160;
                          return (
                            <g key={d.race.id}>
                              {i > 0 && (() => {
                                const px = 40 + ((i - 1) / (formData.length - 1 || 1)) * 440;
                                const py = 180 - (formData[i - 1].totalPts / maxPts) * 160;
                                return <line x1={px} y1={py} x2={x} y2={y} stroke={color} strokeWidth="2" strokeLinecap="round" />;
                              })()}
                              <circle cx={x} cy={y} r="5" fill={color} stroke="#000" strokeWidth="2" />
                              <circle cx={x} cy={y} r="2" fill="#fff" />
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                    {/* Race cards */}
                    <div className="space-y-2">
                      {[...formData].reverse().map((d) => {
                        const displayPos = d.bestPos && d.bestPos < 999 ? `P${d.bestPos}` : "DNF";
                        const posClass = d.bestPos === 1 ? "text-yellow-500" : d.bestPos && d.bestPos <= 3 ? "text-white" : "text-[#A1A1AA]";
                        return (
                          <Link
                            key={d.race.id}
                            to={`/races/${d.race.id}`}
                            className="flex items-center gap-4 px-4 py-3 border border-white/5 bg-[#111111] hover:bg-white/[0.03] transition-colors group"
                          >
                            <div className="w-10 shrink-0 text-center">
                              <span className="text-[9px] text-[#A1A1AA] uppercase tracking-wider font-semibold">{d.race.season}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-sm font-medium text-white group-hover:text-[#E10600] transition-colors block truncate">{d.race.name}</span>
                            </div>
                            <div className="w-10 shrink-0 text-center">
                              <span className={`text-xs font-bold tabular-nums ${posClass}`}>{displayPos}</span>
                            </div>
                            <div className="w-14 shrink-0 text-right">
                              <span className="text-xs font-bold tabular-nums" style={{ color }}>+{d.totalPts}</span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    {/* Team DNA */}
                    {(() => {
                      const classified = results.filter((r) => r.position > 0 && r.position < 999);
                      const totalClassified = classified.length;
                      const totalRaces = results.length;
                      if (totalClassified === 0 && totalRaces === 0) return null;
                      const validGrids = results.filter((r) => Number(r.grid) > 0);
                      const avgGrid = validGrids.length > 0 ? validGrids.reduce((s, r) => s + Number(r.grid), 0) / validGrids.length : 15;
                      const avgFinish = totalClassified > 0 ? classified.reduce((s, r) => s + r.position, 0) / totalClassified : 15;
                      const avgGain = validGrids.length > 0 ? validGrids.reduce((s, r) => s + Math.max(0, Number(r.grid) - r.position), 0) / validGrids.length : 0;
                      const finishRate = totalRaces > 0 ? (totalRaces - results.filter((r) => r.position === 999 || r.positionText === "DNF" || r.positionText === "R").length) / totalRaces : 0;
                      const racePace = Math.min(100, Math.max(0, Math.round(100 - (avgFinish - 1) * 5.5)));
                      const qualiPace = Math.min(100, Math.max(0, Math.round(100 - (avgGrid - 1) * 5.5)));
                      const strategy = Math.min(100, Math.max(0, Math.round(avgGain * 14)));
                      const reliability = Math.min(100, Math.max(0, Math.round(finishRate * 100)));
                      const dna = [
                        { label: "Race Pace", value: racePace, color: "#E10600" },
                        { label: "Qualifying Pace", value: qualiPace, color: "#3B82F6" },
                        { label: "Strategy", value: strategy, color: "#22C55E" },
                        { label: "Reliability", value: reliability, color: "#FFD700" },
                      ];
                      return (
                        <div className="border border-white/5 bg-[#111111] p-5 md:p-6">
                          <h3 className="font-display font-bold text-sm uppercase text-[#A1A1AA] tracking-wider mb-4 pb-2 border-b border-white/5">
                            <Zap className="w-4 h-4 inline-block mr-1.5 text-[#E10600]" />
                            Team DNA
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {dna.map((d) => (
                              <div key={d.label}>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-white" style={{ fontFamily: "var(--font-display)" }}>{d.label}</span>
                                  <span className="text-sm font-black tabular-nums" style={{ fontFamily: "var(--font-display)", color: d.color }}>{d.value}</span>
                                </div>
                                <div className="w-full h-2.5 bg-black/60 overflow-hidden">
                                  <div className="h-full transition-all" style={{ width: `${d.value}%`, backgroundColor: d.color }} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </>
                );
              })()}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
