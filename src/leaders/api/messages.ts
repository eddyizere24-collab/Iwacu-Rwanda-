/**
 * src/leaders/api/messages.ts
 * Section 13: "Messages: GET /conversations · GET /conversations/:id?before= ·
 * POST /messages · POST /messages/read · POST /messages/broadcast"
 */
import { z } from "zod";
import {
  listConversations,
  getThread,
  sendMessageTo,
  markThreadRead,
  broadcastToChildren,
} from "../service/messages";
import { jsonOk, jsonErrFromServiceError, jsonErr, parseJsonBody, getSession, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";
import type { ServiceContext } from "../service/context";

function buildCtx(session: NonNullable<ReturnType<typeof getSession>>, deps: ApiDeps): ServiceContext {
  return { session, repos: deps.repos, placeProvider: deps.placeProvider };
}

export async function getConversations(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const result = await listConversations(buildCtx(session, deps));
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

export async function getConversationThread(req: Request, deps: ApiDeps, id: string): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  if (!id) return jsonErr({ code: "validation_failed", messageRw: "Ushaka ID.", messageEn: "Missing id." });
  const url = new URL(req.url);
  const before = url.searchParams.get("before") ?? undefined;
  const result = await getThread(buildCtx(session, deps), id, { before });
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const sendSchema = z.object({
  targetLevel: z.enum(["igihugu", "akarere", "umurenge", "akagari"]),
  targetPlaceCode: z.string().min(1),
  body: z.string().min(1).max(2000),
});

export async function postMessage(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, sendSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await sendMessageTo(
    buildCtx(session, deps),
    { level: parsed.data.targetLevel, placeScopeCode: parsed.data.targetPlaceCode },
    parsed.data.body,
  );
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data, 201);
}

const readSchema = z.object({ conversationId: z.string().min(1) });

export async function postMessageRead(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, readSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await markThreadRead(buildCtx(session, deps), parsed.data.conversationId);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const broadcastSchema = z.object({ body: z.string().min(1).max(2000) });

export async function postMessageBroadcast(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, broadcastSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await broadcastToChildren(buildCtx(session, deps), parsed.data.body);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data, 201);
}
