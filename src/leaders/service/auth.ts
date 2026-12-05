/**
 * src/leaders/service/auth.ts
 * Section 4 "Entry flow": choose level -> choose place (national skips
 * this) -> type the 6-digit key. On success, issues a signed session
 * token (session.ts). On failure, a single short "wrong key" message —
 * never which part was wrong (section 4: "no technical detail").
 */
import { verifyEntryKey } from "../keys";
import { createSessionToken } from "../session";
import { officeLevelToPlaceLevel } from "../levels";
import { COUNTRY_PLACE_CODE } from "../constants";
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";
import { ok, err, type ServiceResult } from "./context";
import type { OfficeLevel } from "../scope";
import type { PlaceProvider } from "../adapters";
import type { KeysRepo } from "../repo/types";

export interface LoginInput {
  level: OfficeLevel;
  /** Ignored and replaced with the country code for level "igihugu" — national has no place step. */
  placeCode: string;
  key: string;
}

export interface LoginResult {
  level: OfficeLevel;
  placeCode: string;
  issuedAt: number;
  token: string;
}

export async function login(
  keysRepo: KeysRepo,
  placeProvider: PlaceProvider,
  sessionSecret: string,
  input: LoginInput,
): Promise<ServiceResult<LoginResult>> {
  let placeCode = input.placeCode;
  let entryKeyScopeCode = input.placeCode;

  if (input.level === "igihugu") {
    placeCode = COUNTRY_PLACE_CODE;
    entryKeyScopeCode = ""; // entry_keys convention: the single national row has place_scope_code = ''
  } else {
    const place = await placeProvider.getPlace(placeCode);
    const expectedPlaceLevel = officeLevelToPlaceLevel(input.level);
    if (!place || place.level !== expectedPlaceLevel) {
      // Deliberately the same generic message as a wrong key (section 4: "no technical detail").
      return err("wrong_key", rw.auth.wrongKey, en.auth.wrongKey);
    }
  }

  const isValid = await verifyEntryKey(keysRepo, input.level, entryKeyScopeCode, input.key);
  if (!isValid) {
    return err("wrong_key", rw.auth.wrongKey, en.auth.wrongKey);
  }

  const issuedAt = Date.now();
  const token = createSessionToken({ level: input.level, placeCode, issuedAt }, sessionSecret);
  return ok({ level: input.level, placeCode, issuedAt, token });
}
