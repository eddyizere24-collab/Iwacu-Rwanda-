/**
 * src/leaders/api/session.ts
 * Section 13: "Session: POST /session (level, place, key) ·
 * DELETE /session · GET /me"
 */
import { z } from "zod";
import { login } from "../service/auth";
import { getOfficeIdentity } from "../service/office";
import { buildSessionCookieHeader, buildClearSessionCookieHeader } from "../session";
import { jsonOk, jsonErrFromServiceError, parseJsonBody, getSession, getLang, UNAUTHENTICATED_ERROR } from "./http";
import type { ApiDeps } from "./deps";

const loginSchema = z.object({
  level: z.enum(["igihugu", "akarere", "umurenge", "akagari"]),
  place: z.string().max(100).default(""),
  key: z.string().length(6),
});

export async function postSession(req: Request, deps: ApiDeps): Promise<Response> {
  const parsed = await parseJsonBody(req, loginSchema);
  if (!parsed.ok) return jsonErrFromServiceError(parsed.error);

  const result = await login(deps.repos.keys, deps.placeProvider, deps.sessionSecret, {
    level: parsed.data.level,
    placeCode: parsed.data.place,
    key: parsed.data.key,
  });
  if (!result.ok) return jsonErrFromServiceError(result.error);

  const headers = new Headers({ "Content-Type": "application/json" });
  headers.append("Set-Cookie", buildSessionCookieHeader(result.data.token, deps.secureCookies ?? true));
  return new Response(
    JSON.stringify({ ok: true, data: { level: result.data.level, placeCode: result.data.placeCode } }),
    { status: 200, headers },
  );
}

export async function deleteSession(_req: Request, deps: ApiDeps): Promise<Response> {
  const headers = new Headers({ "Content-Type": "application/json" });
  headers.append("Set-Cookie", buildClearSessionCookieHeader(deps.secureCookies ?? true));
  return new Response(JSON.stringify({ ok: true, data: null }), { status: 200, headers });
}

export async function getMe(req: Request, deps: ApiDeps): Promise<Response> {
  const session = getSession(req, deps.sessionSecret);
  if (!session) return jsonErrFromServiceError(UNAUTHENTICATED_ERROR);
  const lang = getLang(req);
  const identity = await getOfficeIdentity(deps.placeProvider, session, lang);
  return jsonOk(identity);
}
