/**
 * src/leaders/api/leaders.ts
 * Section 13: "Leaders: GET /leaders?place=&q=&level= · POST /leaders ·
 * PATCH /leaders/:id · POST /leaders/:id/end"
 */
import { z } from "zod";
import { listLeaders, createLeader, replaceLeader, updateLeader, endLeaderTerm } from "../service/leaders";
import { bulkImportLeaders, parseBulkText } from "../service/bulkImport";
import { jsonOk, jsonErrFromServiceError, jsonErr, parseJsonBody, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";
import type { ServiceContext } from "../service/context";
import type { LeaderLevel } from "../repo/types";

function buildCtx(session: NonNullable<ReturnType<typeof getSession>>, deps: ApiDeps): ServiceContext {
  return { session, repos: deps.repos, placeProvider: deps.placeProvider };
}

const LEADER_LEVELS: readonly LeaderLevel[] = ["akarere", "umurenge", "akagari", "umudugudu"];

function parseLeaderLevel(value: string | null): LeaderLevel | undefined {
  return value && (LEADER_LEVELS as readonly string[]).includes(value) ? (value as LeaderLevel) : undefined;
}

export async function getLeaders(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);

  const url = new URL(req.url);
  const result = await listLeaders(buildCtx(session, deps), {
    scopeCode: url.searchParams.get("place") ?? undefined,
    query: url.searchParams.get("q") ?? undefined,
    levelFilter: parseLeaderLevel(url.searchParams.get("level")),
  });
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const createLeaderSchema = z.object({
  placeScopeCode: z.string().min(1),
  positionCode: z.string().min(1),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  social: z.record(z.string(), z.string()).optional(),
  goals: z.string().max(2000).optional(),
  officeLocation: z.string().max(200).optional(),
  workingHours: z.string().max(200).optional(),
  startDate: z.string().max(10).optional(),
  /** When set, replaces this leader's term instead of creating a fresh conflict (section 6's "Rangiza manda umushyireho uyu"). */
  replaceLeaderId: z.string().optional(),
});

export async function postLeaders(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, createLeaderSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const { replaceLeaderId, ...input } = parsed.data;
  const ctx = buildCtx(session, deps);
  const result = replaceLeaderId ? await replaceLeader(ctx, replaceLeaderId, input) : await createLeader(ctx, input);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data, 201);
}

const patchLeaderSchema = z.object({
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional(),
  social: z.record(z.string(), z.string()).optional(),
  goals: z.string().max(2000).optional(),
  officeLocation: z.string().max(200).optional(),
  workingHours: z.string().max(200).optional(),
  startDate: z.string().max(10).optional(),
});

export async function patchLeader(req: Request, deps: ApiDeps, id: string): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  if (!id) return jsonErr({ code: "validation_failed", messageRw: "Ushaka ID.", messageEn: "Missing id." });
  const parsed = await parseJsonBody(req, patchLeaderSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await updateLeader(buildCtx(session, deps), id, parsed.data);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

export async function postLeaderEnd(req: Request, deps: ApiDeps, id: string): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  if (!id) return jsonErr({ code: "validation_failed", messageRw: "Ushaka ID.", messageEn: "Missing id." });

  const result = await endLeaderTerm(buildCtx(session, deps), id);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const importSchema = z.object({ text: z.string().max(200_000) });

/** "Injiza urutonde": POST /leaders/import { text } — one leader per line, see service/bulkImport.ts. */
export async function postLeadersImport(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const body = await parseJsonBody(req, importSchema);
  if (!body.ok) return jsonErrFromServiceError(body.error);
  const result = await bulkImportLeaders(buildCtx(session, deps), parseBulkText(body.data.text));
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}
