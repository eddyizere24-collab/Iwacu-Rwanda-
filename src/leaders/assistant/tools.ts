/**
 * src/leaders/assistant/tools.ts
 *
 * Section 8: "Tools (zod-validated, each calls the same service
 * functions as the screens, so permissions are identical): find_leaders,
 * get_place_status, list_missing_leaders, add_leader, update_leader,
 * end_leader_term, register_village, send_message, explain_my_scope."
 *
 * "Hard rules: never act outside the office's scope (enforced in the
 * tool layer, not in a prompt); never invent data." Every tool below
 * goes through the exact same service/*.ts functions the UI uses, so
 * scope enforcement lives in exactly one place (scope.ts), not here.
 *
 * "Writes need confirmation: a write tool returns a proposal ... It
 * executes only after the user confirms." So a write tool's `run()`
 * NEVER mutates anything — it resolves fuzzy input (place names, etc.)
 * into canonical arguments and a human-readable summary, and returns a
 * proposal. `commitTool()` is called only after the user taps "Emeza",
 * and only then calls the mutating service function.
 */
import { z } from "zod";
import * as leadersService from "../service/leaders";
import * as villagesService from "../service/villages";
import * as messagesService from "../service/messages";
import * as homeService from "../service/home";
import { positionsForLevel, getPosition } from "../positions";
import { placeLevelToLeaderLevel, nextLeaderLevel } from "../levels";
import { canAct } from "../scope";
import { rw } from "../i18n/rw";
import { en } from "../i18n/en";
import { t } from "../i18n/index";
import type { ServiceContext } from "../service/context";
import type { OfficeRef } from "../repo/types";
import type { AssistantToolSpec } from "./provider";

export type ToolResult =
  | { kind: "data"; data: unknown }
  | { kind: "proposal"; toolName: string; args: Record<string, unknown>; summaryRw: string; summaryEn: string }
  | { kind: "error"; messageRw: string; messageEn: string };

export interface ToolDefinition {
  name: string;
  description: string;
  isWrite: boolean;
  schema: z.ZodTypeAny;
  /** Reads: performs the read. Writes: validates and builds the proposal — never mutates. */
  run(rawArgs: unknown, ctx: ServiceContext): Promise<ToolResult>;
  /** Writes only: actually performs the mutation, called after the user confirms, using the proposal's resolved args. */
  commit?(resolvedArgs: Record<string, unknown>, ctx: ServiceContext): Promise<ToolResult>;
}

function dataResult(data: unknown): ToolResult {
  return { kind: "data", data };
}
function errorResult(messageRw: string, messageEn: string): ToolResult {
  return { kind: "error", messageRw, messageEn };
}

async function findPlace(ctx: ServiceContext, query: string) {
  const matches = await ctx.placeProvider.search(query, ctx.session.placeCode, 5);
  return matches;
}

// ---------------------------------------------------------------------------
// find_leaders (read)
// ---------------------------------------------------------------------------
const findLeadersSchema = z.object({ query: z.string().min(1).max(100) });

const findLeadersTool: ToolDefinition = {
  name: "find_leaders",
  description: "Search for leaders by name within the office's own territory.",
  isWrite: false,
  schema: findLeadersSchema,
  async run(rawArgs, ctx) {
    const parsed = findLeadersSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const result = await leadersService.listLeaders(ctx, { query: parsed.data.query });
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

// ---------------------------------------------------------------------------
// get_place_status (read) — "Ese umuyobozi w'Umurenge wa X ahari?"
// ---------------------------------------------------------------------------
const getPlaceStatusSchema = z.object({ placeQuery: z.string().min(1).max(100) });

const getPlaceStatusTool: ToolDefinition = {
  name: "get_place_status",
  description: "Looks up whether a named place (within the office's territory) has a recorded leader.",
  isWrite: false,
  schema: getPlaceStatusSchema,
  async run(rawArgs, ctx) {
    const parsed = getPlaceStatusSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const matches = await findPlace(ctx, parsed.data.placeQuery);
    const place = matches[0];
    if (!place) return errorResult(rw.assistant.nothingFound, en.assistant.nothingFound);
    const leaderLevel = placeLevelToLeaderLevel(place.level);
    if (!leaderLevel) return errorResult(rw.assistant.nothingFound, en.assistant.nothingFound);
    const result = await leadersService.listLeaders(ctx, { scopeCode: place.code, levelFilter: leaderLevel });
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    const leaders = result.data.filter((l) => l.placeScopeCode === place.code);
    return dataResult({ place, leaders });
  },
};

// ---------------------------------------------------------------------------
// list_missing_leaders (read)
// ---------------------------------------------------------------------------
const listMissingLeadersSchema = z.object({});

const listMissingLeadersTool: ToolDefinition = {
  name: "list_missing_leaders",
  description: "Lists places directly below the office that have no recorded leader.",
  isWrite: false,
  schema: listMissingLeadersSchema,
  async run(_rawArgs, ctx) {
    const result = await homeService.getHomeTodo(ctx);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data.placesWithoutLeader);
  },
};

// ---------------------------------------------------------------------------
// add_leader (write)
// ---------------------------------------------------------------------------
const addLeaderSchema = z.object({
  placeQuery: z.string().min(1).max(100),
  positionCode: z.string().optional(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  phone: z.string().optional(),
});

const addLeaderTool: ToolDefinition = {
  name: "add_leader",
  description: "Proposes adding a new leader at a named place within the office's territory.",
  isWrite: true,
  schema: addLeaderSchema,
  async run(rawArgs, ctx) {
    const parsed = addLeaderSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const { placeQuery, firstName, lastName, phone } = parsed.data;

    const matches = await findPlace(ctx, placeQuery);
    const place = matches[0];
    if (!place || !canAct(ctx.session, place.code)) {
      return errorResult(rw.assistant.outOfScope, en.assistant.outOfScope);
    }
    const level = placeLevelToLeaderLevel(place.level);
    if (!level) return errorResult(rw.assistant.nothingFound, en.assistant.nothingFound);

    let positionCode = parsed.data.positionCode;
    if (!positionCode) {
      const options = positionsForLevel(level);
      if (options.length !== 1) {
        return errorResult(
          "Hari imyanya myinshi aha. Koresha Abayobozi > Ongeraho kugira ngo uhitemo umwanya.",
          "There are several positions here. Use Leaders > Add to choose the position.",
        );
      }
      positionCode = options[0]!.code;
    }
    const position = getPosition(positionCode);
    if (!position || position.level !== level) {
      return errorResult("Uyu mwanya ntabwo uhuye n'urwego.", "That position doesn't match this level.");
    }

    const summaryRw = `Ongeraho ${firstName} ${lastName} nk'umuyobozi (${rw.positions[position.labelKey]}) muri ${place.nameRw}?`;
    const summaryEn = `Add ${firstName} ${lastName} as leader (${en.positions[position.labelKey]}) in ${place.nameEn ?? place.nameRw}?`;
    return {
      kind: "proposal",
      toolName: "add_leader",
      args: { placeScopeCode: place.code, positionCode, firstName, lastName, phone: phone ?? null },
      summaryRw,
      summaryEn,
    };
  },
  async commit(resolvedArgs, ctx) {
    const result = await leadersService.createLeader(ctx, resolvedArgs as unknown as leadersService.CreateLeaderInput);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

// ---------------------------------------------------------------------------
// update_leader (write)
// ---------------------------------------------------------------------------
const updateLeaderSchema = z.object({
  leaderId: z.string().min(1),
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

const updateLeaderTool: ToolDefinition = {
  name: "update_leader",
  description: "Proposes editing an existing leader's details.",
  isWrite: true,
  schema: updateLeaderSchema,
  async run(rawArgs, ctx) {
    const parsed = updateLeaderSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const { leaderId, ...patch } = parsed.data;
    const existing = await leadersService.getLeader(ctx, leaderId);
    if (!existing.ok) return errorResult(existing.error.messageRw, existing.error.messageEn);

    const summaryRw = `Hindura amakuru ya ${existing.data.firstName} ${existing.data.lastName}?`;
    const summaryEn = `Update ${existing.data.firstName} ${existing.data.lastName}'s details?`;
    return { kind: "proposal", toolName: "update_leader", args: { leaderId, ...patch }, summaryRw, summaryEn };
  },
  async commit(resolvedArgs, ctx) {
    const { leaderId, ...patch } = resolvedArgs as { leaderId: string } & Record<string, unknown>;
    const result = await leadersService.updateLeader(ctx, leaderId, patch);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

// ---------------------------------------------------------------------------
// end_leader_term (write)
// ---------------------------------------------------------------------------
const endLeaderTermSchema = z.object({ leaderId: z.string().min(1) });

const endLeaderTermTool: ToolDefinition = {
  name: "end_leader_term",
  description: "Proposes ending a leader's term.",
  isWrite: true,
  schema: endLeaderTermSchema,
  async run(rawArgs, ctx) {
    const parsed = endLeaderTermSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const existing = await leadersService.getLeader(ctx, parsed.data.leaderId);
    if (!existing.ok) return errorResult(existing.error.messageRw, existing.error.messageEn);
    const name = `${existing.data.firstName} ${existing.data.lastName}`;
    return {
      kind: "proposal",
      toolName: "end_leader_term",
      args: { leaderId: parsed.data.leaderId },
      summaryRw: t(rw.leaders.endTermConfirm, { name }),
      summaryEn: t(en.leaders.endTermConfirm, { name }),
    };
  },
  async commit(resolvedArgs, ctx) {
    const { leaderId } = resolvedArgs as { leaderId: string };
    const result = await leadersService.endLeaderTerm(ctx, leaderId);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

// ---------------------------------------------------------------------------
// register_village (write)
// ---------------------------------------------------------------------------
const registerVillageSchema = z.object({ cellQuery: z.string().min(1).max(100), nameKiny: z.string().min(1).max(100) });

const registerVillageTool: ToolDefinition = {
  name: "register_village",
  description: "Proposes registering a new village name under a named cell.",
  isWrite: true,
  schema: registerVillageSchema,
  async run(rawArgs, ctx) {
    const parsed = registerVillageSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const matches = await findPlace(ctx, parsed.data.cellQuery);
    const cell = matches.find((p) => p.level === "cell") ?? matches[0];
    if (!cell || cell.level !== "cell" || !canAct(ctx.session, cell.code)) {
      return errorResult(rw.assistant.outOfScope, en.assistant.outOfScope);
    }
    return {
      kind: "proposal",
      toolName: "register_village",
      args: { cellScopeCode: cell.code, nameKiny: parsed.data.nameKiny },
      summaryRw: `Andika umudugudu "${parsed.data.nameKiny}" muri ${cell.nameRw}?`,
      summaryEn: `Register the village "${parsed.data.nameKiny}" in ${cell.nameEn ?? cell.nameRw}?`,
    };
  },
  async commit(resolvedArgs, ctx) {
    const { cellScopeCode, nameKiny } = resolvedArgs as { cellScopeCode: string; nameKiny: string };
    const result = await villagesService.registerVillage(ctx, cellScopeCode, nameKiny);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

// ---------------------------------------------------------------------------
// send_message (write)
// ---------------------------------------------------------------------------
const sendMessageSchema = z.object({ targetQuery: z.string().min(1).max(100), body: z.string().min(1).max(2000) });

const sendMessageTool: ToolDefinition = {
  name: "send_message",
  description: "Proposes sending a message to another office the caller is allowed to message.",
  isWrite: true,
  schema: sendMessageSchema,
  async run(rawArgs, ctx) {
    const parsed = sendMessageSchema.safeParse(rawArgs);
    if (!parsed.success) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
    const matches = await findPlace(ctx, parsed.data.targetQuery);
    const place = matches[0];
    if (!place) return errorResult(rw.assistant.nothingFound, en.assistant.nothingFound);
    const officeLevel = placeLevelToLeaderLevelAsOffice(place.level);
    if (!officeLevel) return errorResult(rw.assistant.outOfScope, en.assistant.outOfScope);
    const target: OfficeRef = { level: officeLevel, placeScopeCode: place.code };
    return {
      kind: "proposal",
      toolName: "send_message",
      args: { targetLevel: target.level, targetPlaceCode: target.placeScopeCode, body: parsed.data.body },
      summaryRw: `Ohereza ubutumwa kuri ${place.nameRw}: "${parsed.data.body}"?`,
      summaryEn: `Send this message to ${place.nameEn ?? place.nameRw}: "${parsed.data.body}"?`,
    };
  },
  async commit(resolvedArgs, ctx) {
    const { targetLevel, targetPlaceCode, body } = resolvedArgs as {
      targetLevel: OfficeRef["level"];
      targetPlaceCode: string;
      body: string;
    };
    const result = await messagesService.sendMessageTo(ctx, { level: targetLevel, placeScopeCode: targetPlaceCode }, body);
    if (!result.ok) return errorResult(result.error.messageRw, result.error.messageEn);
    return dataResult(result.data);
  },
};

function placeLevelToLeaderLevelAsOffice(level: string): OfficeRef["level"] | null {
  if (level === "country") return "igihugu";
  if (level === "district") return "akarere";
  if (level === "sector") return "umurenge";
  if (level === "cell") return "akagari";
  return null;
}

// ---------------------------------------------------------------------------
// explain_my_scope (read)
// ---------------------------------------------------------------------------
const explainScopeSchema = z.object({});

const explainMyScopeTool: ToolDefinition = {
  name: "explain_my_scope",
  description: "Explains, in plain language, which places and offices this office manages.",
  isWrite: false,
  schema: explainScopeSchema,
  async run(_rawArgs, ctx) {
    const place = await ctx.placeProvider.getPlace(ctx.session.placeCode);
    const childLevel = nextLeaderLevel(ctx.session.level);
    return dataResult({
      office: { level: ctx.session.level, placeCode: ctx.session.placeCode, name: place?.nameRw ?? ctx.session.placeCode },
      managesLevel: childLevel,
    });
  },
};

// ---------------------------------------------------------------------------

export const TOOLS: ToolDefinition[] = [
  findLeadersTool,
  getPlaceStatusTool,
  listMissingLeadersTool,
  addLeaderTool,
  updateLeaderTool,
  endLeaderTermTool,
  registerVillageTool,
  sendMessageTool,
  explainMyScopeTool,
];

const TOOLS_BY_NAME = new Map(TOOLS.map((tool) => [tool.name, tool]));

export function getTool(name: string): ToolDefinition | undefined {
  return TOOLS_BY_NAME.get(name);
}

export function toolSpecs(): AssistantToolSpec[] {
  return TOOLS.map((tool) => ({ name: tool.name, description: tool.description }));
}

export async function runTool(name: string, rawArgs: unknown, ctx: ServiceContext): Promise<ToolResult> {
  const tool = TOOLS_BY_NAME.get(name);
  if (!tool) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
  return tool.run(rawArgs, ctx);
}

export async function commitTool(
  name: string,
  resolvedArgs: Record<string, unknown>,
  ctx: ServiceContext,
): Promise<ToolResult> {
  const tool = TOOLS_BY_NAME.get(name);
  if (!tool || !tool.commit) return errorResult(rw.assistant.errorGeneric, en.assistant.errorGeneric);
  return tool.commit(resolvedArgs, ctx);
}
