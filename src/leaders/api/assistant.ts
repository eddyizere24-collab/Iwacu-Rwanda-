/**
 * src/leaders/api/assistant.ts
 * Section 13: "Assistant: POST /assistant (message) ·
 * POST /assistant/confirm (proposal id, confirm|cancel) ·
 * GET /assistant/history"
 */
import { z } from "zod";
import { handleUserMessage, confirmProposal, cancelProposal, getHistory } from "../service/assistant";
import { jsonOk, jsonErrFromServiceError, parseJsonBody, getSession, getLang, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";
import type { ServiceContext } from "../service/context";

function buildCtx(session: NonNullable<ReturnType<typeof getSession>>, deps: ApiDeps): ServiceContext {
  return { session, repos: deps.repos, placeProvider: deps.placeProvider };
}

const messageSchema = z.object({ message: z.string().min(1).max(2000) });

export async function postAssistant(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, messageSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const lang = getLang(req);
  const result = await handleUserMessage(buildCtx(session, deps), deps.assistantProvider, lang, parsed.data.message);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

const confirmSchema = z.object({ proposalId: z.string().min(1), action: z.enum(["confirm", "cancel"]) });

export async function postAssistantConfirm(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const parsed = await parseJsonBody(req, confirmSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const lang = getLang(req);
  const ctx = buildCtx(session, deps);
  const result =
    parsed.data.action === "confirm"
      ? await confirmProposal(ctx, parsed.data.proposalId, lang)
      : await cancelProposal(ctx, parsed.data.proposalId, lang);
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}

export async function getAssistantHistory(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const result = await getHistory(buildCtx(session, deps));
  if (!result.ok) return jsonErrFromServiceError(result.error);
  return jsonOk(result.data);
}
