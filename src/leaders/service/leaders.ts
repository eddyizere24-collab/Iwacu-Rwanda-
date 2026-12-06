/**
 * src/leaders/service/leaders.ts
 * Business rules for the "Abayobozi" tab (section 6) and the
 * leader-related assistant tools (section 8) — both call these same
 * functions, so permissions and conflict handling are identical.
 */
import { canAct } from "../scope";
import { isValidPositionForLevel, getPosition } from "../positions";
import { placeLevelToLeaderLevel } from "../levels";
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";
import { t } from "../i18n/index";
import { ok, err, type ServiceContext, type ServiceResult } from "./context";
import type { Leader, LeaderLevel, NewLeaderRecord, LeaderPatch } from "../repo/types";

export interface LeaderListInput {
  scopeCode?: string;
  query?: string;
  levelFilter?: LeaderLevel;
  onlyActive?: boolean;
}

export async function listLeaders(ctx: ServiceContext, input: LeaderListInput): Promise<ServiceResult<Leader[]>> {
  const scopeCode = input.scopeCode ?? ctx.session.placeCode;
  if (!canAct(ctx.session, scopeCode)) {
    return err("forbidden", "Ntabwo wemerewe kureba aha.", "You're not allowed to view this place.");
  }
  const leaders = await ctx.repos.leaders.listByScope({
    scopeCode,
    query: input.query,
    levelFilter: input.levelFilter,
    onlyActive: input.onlyActive,
  });
  return ok(leaders);
}

export async function getLeader(ctx: ServiceContext, id: string): Promise<ServiceResult<Leader>> {
  const leader = await ctx.repos.leaders.getById(id);
  if (!leader || !canAct(ctx.session, leader.placeScopeCode)) {
    return err("not_found", "Nta muyobozi uboneka.", "Leader not found.");
  }
  return ok(leader);
}

/** Loose validation on purpose (section 6: "validate loosely and format on display"). */
export function isPlausibleRwandanPhone(phone: string): boolean {
  const digits = phone.replace(/[\s-]/g, "");
  return /^(\+?250)?0?7[0-9]{8}$/.test(digits);
}

export interface CreateLeaderInput {
  placeScopeCode: string;
  positionCode: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  email?: string | null;
  social?: Record<string, string>;
  goals?: string | null;
  officeLocation?: string | null;
  workingHours?: string | null;
  startDate?: string | null;
}

async function validateCreateInput(
  ctx: ServiceContext,
  input: CreateLeaderInput,
): Promise<{ level: LeaderLevel } | ServiceResult<never>> {
  if (!canAct(ctx.session, input.placeScopeCode)) {
    return err("forbidden", "Ntabwo wemerewe kongeraho umuyobozi aha.", "You're not allowed to add a leader here.");
  }
  const place = await ctx.placeProvider.getPlace(input.placeScopeCode);
  if (!place) {
    return err("invalid_place", "Aho ayobora ntago bizwi.", "That place could not be found.");
  }
  const level = placeLevelToLeaderLevel(place.level);
  if (!level) {
    return err("invalid_place", "Ntabwo bishoboka kongeraho umuyobozi kuri uru rwego.", "Leaders can't be added at this level.");
  }
  if (!isValidPositionForLevel(input.positionCode, level)) {
    return err("invalid_position", "Uyu mwanya ntabwo uhuye n'urwego.", "That position doesn't match this level.");
  }
  if (!input.firstName.trim() || !input.lastName.trim()) {
    return err("validation_failed", rw.common.requiredField, en.common.requiredField);
  }
  if (input.phone && !isPlausibleRwandanPhone(input.phone)) {
    return err("invalid_phone", rw.leaders.phoneInvalid, en.leaders.phoneInvalid);
  }
  return { level };
}

function toNewRecord(input: CreateLeaderInput, level: LeaderLevel): NewLeaderRecord {
  return {
    level,
    placeScopeCode: input.placeScopeCode,
    positionCode: input.positionCode,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: input.phone ?? null,
    email: input.email ?? null,
    social: input.social ?? {},
    goals: input.goals ?? null,
    officeLocation: input.officeLocation ?? null,
    workingHours: input.workingHours ?? null,
    startDate: input.startDate ?? null,
  };
}

/**
 * Creates a leader, UNLESS the position is already held by an active
 * leader at this exact place — then it returns a `position_conflict`
 * error carrying the existing leader's id, so the caller can offer
 * "end their term and add this person" (replaceLeader below).
 */
export async function createLeader(ctx: ServiceContext, input: CreateLeaderInput): Promise<ServiceResult<Leader>> {
  const validated = await validateCreateInput(ctx, input);
  if ("ok" in validated) return validated;

  const existing = await ctx.repos.leaders.getActiveByPlaceAndPosition(input.placeScopeCode, input.positionCode);
  if (existing) {
    const name = `${existing.firstName} ${existing.lastName}`;
    return {
      ok: false,
      error: {
        code: "position_conflict",
        messageRw: t(rw.leaders.conflictActiveHolder, { name }),
        messageEn: t(en.leaders.conflictActiveHolder, { name }),
        existingLeaderId: existing.id,
      },
    };
  }

  const created = await ctx.repos.leaders.create(toNewRecord(input, validated.level));
  await ctx.repos.leaderEvents.record({ leaderId: created.id, office: officeRefFromSession(ctx), action: "created" });
  return ok(created);
}

/** Ends `existingLeaderId`'s term and creates the new leader in its place (section 6 conflict resolution). */
export async function replaceLeader(
  ctx: ServiceContext,
  existingLeaderId: string,
  input: CreateLeaderInput,
): Promise<ServiceResult<Leader>> {
  const validated = await validateCreateInput(ctx, input);
  if ("ok" in validated) return validated;

  const existing = await ctx.repos.leaders.getById(existingLeaderId);
  if (!existing || !canAct(ctx.session, existing.placeScopeCode)) {
    return err("not_found", "Nta muyobozi uboneka.", "Leader not found.");
  }
  await ctx.repos.leaders.endTerm(existingLeaderId);
  await ctx.repos.leaderEvents.record({ leaderId: existingLeaderId, office: officeRefFromSession(ctx), action: "ended" });

  const created = await ctx.repos.leaders.create(toNewRecord(input, validated.level));
  await ctx.repos.leaderEvents.record({ leaderId: created.id, office: officeRefFromSession(ctx), action: "created" });
  return ok(created);
}

export async function updateLeader(ctx: ServiceContext, id: string, patch: LeaderPatch): Promise<ServiceResult<Leader>> {
  const existing = await ctx.repos.leaders.getById(id);
  if (!existing || !canAct(ctx.session, existing.placeScopeCode)) {
    return err("not_found", "Nta muyobozi uboneka.", "Leader not found.");
  }
  if (patch.phone && !isPlausibleRwandanPhone(patch.phone)) {
    return err("invalid_phone", rw.leaders.phoneInvalid, en.leaders.phoneInvalid);
  }
  const updated = await ctx.repos.leaders.update(id, patch);
  await ctx.repos.leaderEvents.record({ leaderId: id, office: officeRefFromSession(ctx), action: "updated" });
  return ok(updated);
}

export async function endLeaderTerm(ctx: ServiceContext, id: string): Promise<ServiceResult<Leader>> {
  const existing = await ctx.repos.leaders.getById(id);
  if (!existing || !canAct(ctx.session, existing.placeScopeCode)) {
    return err("not_found", "Nta muyobozi uboneka.", "Leader not found.");
  }
  const updated = await ctx.repos.leaders.endTerm(id);
  await ctx.repos.leaderEvents.record({ leaderId: id, office: officeRefFromSession(ctx), action: "ended" });
  return ok(updated);
}

function officeRefFromSession(ctx: ServiceContext) {
  return { level: ctx.session.level, placeScopeCode: ctx.session.placeCode };
}

// Re-exported for callers that need to show a position's label (UI, assistant summaries).
export { getPosition };
