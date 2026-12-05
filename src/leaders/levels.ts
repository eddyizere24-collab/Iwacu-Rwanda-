/**
 * src/leaders/levels.ts
 *
 * The brief uses three related but distinct level vocabularies:
 *   - OfficeLevel (scope.ts): igihugu/akarere/umurenge/akagari — the
 *     four levels that can log in, matching the entry_keys DB enum.
 *   - PlaceLevel (adapters.ts Place.level): country/district/sector/
 *     cell/village — the English words used by the place tree.
 *   - LeaderLevel (repo/types.ts): akarere/umurenge/akagari/umudugudu —
 *     the leaders table's DB enum (section 11), which extends down to
 *     village since a village can hold a recorded leader even though
 *     it never logs in.
 * This file is the one place that translates between them.
 */
import type { OfficeLevel } from "./scope";
import type { LeaderLevel } from "./repo/types";
import type { Place } from "./adapters";

export type PlaceLevel = Place["level"];

const OFFICE_TO_PLACE: Record<OfficeLevel, PlaceLevel> = {
  igihugu: "country",
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
};

const PLACE_TO_OFFICE: Partial<Record<PlaceLevel, OfficeLevel>> = {
  country: "igihugu",
  district: "akarere",
  sector: "umurenge",
  cell: "akagari",
};

const LEADER_TO_PLACE: Record<LeaderLevel, PlaceLevel> = {
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
  umudugudu: "village",
};

const PLACE_TO_LEADER: Partial<Record<PlaceLevel, LeaderLevel>> = {
  district: "akarere",
  sector: "umurenge",
  cell: "akagari",
  village: "umudugudu",
};

export function officeLevelToPlaceLevel(level: OfficeLevel): PlaceLevel {
  return OFFICE_TO_PLACE[level];
}

export function placeLevelToOfficeLevel(level: PlaceLevel): OfficeLevel | null {
  return PLACE_TO_OFFICE[level] ?? null;
}

export function leaderLevelToPlaceLevel(level: LeaderLevel): PlaceLevel {
  return LEADER_TO_PLACE[level];
}

export function placeLevelToLeaderLevel(level: PlaceLevel): LeaderLevel | null {
  return PLACE_TO_LEADER[level] ?? null;
}

/** The leader level directly below an office level — used by Ahabanza's to-do list (section 6) and list_missing_leaders (section 8). */
const OFFICE_TO_NEXT_LEADER_LEVEL: Record<OfficeLevel, LeaderLevel> = {
  igihugu: "akarere",
  akarere: "umurenge",
  umurenge: "akagari",
  akagari: "umudugudu",
};

export function nextLeaderLevel(level: OfficeLevel): LeaderLevel {
  return OFFICE_TO_NEXT_LEADER_LEVEL[level];
}
