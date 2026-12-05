/**
 * src/leaders/keys.ts
 *
 * Section 4 "Keys": the only file that touches entry_keys. Keys are
 * stored as plain text in entry_keys.key_value for now — deliberate,
 * and isolated here so hashing can replace it later without touching
 * any other file.
 *
 * verifyEntryKey() is the single function that must contain every
 * security TODO (section 4 "Security hooks: mark, do not build"):
 * attempt limits/lockout, key hashing, audit review, and a second
 * factor for the national office. None of those are implemented now.
 */
import type { OfficeLevel } from "./scope";
import type { EntryKey, KeysRepo } from "./repo/types";

const KEY_PATTERN = /^[0-9]{6}$/;

export function isValidKeyFormat(value: string): boolean {
  return KEY_PATTERN.test(value);
}

export function generateRandomKey(): string {
  const n = Math.floor(Math.random() * 1_000_000);
  return n.toString().padStart(6, "0");
}

/**
 * Checks a candidate 6-digit key against the stored key for (level, placeScopeCode).
 * Returns true/false; never throws on a wrong key (that is an expected outcome,
 * not an error — the caller shows the short Kinyarwanda "wrong key" message).
 */
export async function verifyEntryKey(
  repo: KeysRepo,
  level: OfficeLevel,
  placeScopeCode: string,
  candidateKey: string,
): Promise<boolean> {
  // TODO(security): attempt limits and lockout — count failed attempts per
  // (level, placeScopeCode) and temporarily block after too many, before any
  // comparison happens below.

  if (!isValidKeyFormat(candidateKey)) return false;

  const stored: EntryKey | null = await repo.get(level, placeScopeCode);
  if (!stored) return false;

  // TODO(security): key hashing — `stored.keyValue` is plain text today
  // (section 4, deliberate for now). Replace this direct comparison with a
  // hash check once entry_keys stores a hash instead of plain text; nothing
  // outside this file should need to change.
  const isMatch = stored.keyValue === candidateKey;

  // TODO(security): audit review — record every verification attempt
  // (level, placeScopeCode, timestamp, outcome) to an append-only log for
  // later review, independent of leader_events.

  // TODO(security): second factor for the national (igihugu) office — a
  // single 6-digit key is not enough protection for the national account
  // long-term; add a second factor before this office controls production
  // data.

  return isMatch;
}

/**
 * Section 4: "a small key icon opens a sheet showing the current key...
 * and Hindura (generate a new random 6-digit key)."
 */
export async function getCurrentKey(repo: KeysRepo, level: OfficeLevel, placeScopeCode: string): Promise<string | null> {
  const stored = await repo.get(level, placeScopeCode);
  return stored?.keyValue ?? null;
}

/**
 * Issues or resets a key. The caller (service/keysService.ts) must already
 * have confirmed with scope.canIssueKeyFor that the issuer may act on this
 * target — this function does not check permissions itself.
 */
export async function issueOrResetKey(
  repo: KeysRepo,
  level: OfficeLevel,
  placeScopeCode: string,
  issuedByLevel: OfficeLevel | null,
): Promise<string> {
  const newKey = generateRandomKey();
  await repo.upsert(level, placeScopeCode, newKey, issuedByLevel);
  return newKey;
}

/** Seeds the national key the first time it is needed, in case migration.sql's seed row is missing (defensive, dev-friendly). */
export async function ensureNationalKeySeeded(repo: KeysRepo, seedValue = "000000"): Promise<void> {
  const existing = await repo.get("igihugu", "");
  if (!existing) {
    await repo.upsert("igihugu", "", seedValue, null);
  }
}
