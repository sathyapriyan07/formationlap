import teamColors from "../data/team-colors.json";
import type { Constructor } from "../types";

const BY_NAME = teamColors.byName as Record<string, string>;
const BY_ID = teamColors.byId as Record<string, string>;

const NAME_KEYS = Object.keys(BY_NAME).sort((a, b) => b.length - a.length);

export function normalizeTeamName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function getTeamColor(constructorId: string, name: string, fallback = "#FFFFFF"): string {
  const id = constructorId.toLowerCase();
  if (BY_ID[id]) return BY_ID[id];

  const normalized = normalizeTeamName(name);
  if (BY_NAME[normalized]) return BY_NAME[normalized];

  for (const key of NAME_KEYS) {
    if (normalized.includes(key)) return BY_NAME[key];
  }

  return fallback;
}

export function resolveTeamColor(
  team?: Pick<Constructor, "id" | "name" | "colorCode"> | null,
  fallback = "#E10600"
): string {
  if (!team) return fallback;
  const catalogColor = getTeamColor(team.id, team.name, "");
  if (catalogColor) return catalogColor;
  return team.colorCode || fallback;
}

export function withTeamColor<T extends Pick<Constructor, "id" | "name" | "colorCode">>(team: T): T {
  return { ...team, colorCode: getTeamColor(team.id, team.name, team.colorCode) };
}
