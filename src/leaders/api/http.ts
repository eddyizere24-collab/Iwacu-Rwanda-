/**
 * src/leaders/api/http.ts
 *
 * Section 13: "All responses are { ok: true, data } or
 * { ok: false, error: { code, message_rw, message_en } }." Every
 * handler in api/ is a pure function (Request, deps) => Response — the
 * Next.js route files under src/app/api/abayobozi/** just call these.
 */
import { z } from "zod";
import { verifySessionToken, SESSION_COOKIE_NAME } from "../session";
import type { SessionPayload } from "../session";
import type { ServiceError } from "../service/context";

export function jsonOk(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ ok: true, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function jsonErr(error: ServiceError, status = 400): Response {
  return new Response(
    JSON.stringify({
      ok: false,
      error: {
        code: error.code,
        message_rw: error.messageRw,
        message_en: error.messageEn,
        ...(error.existingLeaderId ? { existing_leader_id: error.existingLeaderId } : {}),
      },
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

/** Maps a service error code to the right HTTP status — the body always carries the bilingual message either way. */
export function statusForErrorCode(code: string): number {
  switch (code) {
    case "unauthenticated":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "wrong_key":
    case "validation_failed":
    case "invalid_place":
    case "invalid_position":
    case "invalid_phone":
    case "duplicate_village":
    case "already_resolved":
      return 400;
    case "position_conflict":
      return 409;
    default:
      return 400;
  }
}

export function jsonErrFromServiceError(error: ServiceError): Response {
  return jsonErr(error, statusForErrorCode(error.code));
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

export function getSession(req: Request, sessionSecret: string): SessionPayload | null {
  const cookies = parseCookies(req.headers.get("cookie"));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  return verifySessionToken(token, sessionSecret);
}

export const UNAUTHENTICATED_ERROR: ServiceError = {
  code: "unauthenticated",
  messageRw: "Ntago winjiye. Injira nanone.",
  messageEn: "You're signed out. Please sign in again.",
};

export async function parseJsonBody<S extends z.ZodTypeAny>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; error: ServiceError }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      ok: false,
      error: { code: "validation_failed", messageRw: "Amakuru ntayo ahagije.", messageEn: "Invalid request body." },
    };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "validation_failed", messageRw: "Amakuru ntayo ahagije.", messageEn: "Invalid request body." },
    };
  }
  return { ok: true, data: parsed.data };
}

export function getLang(req: Request): "rw" | "en" | "fr" {
  const url = new URL(req.url);
  const q = url.searchParams.get("lang");
  if (q === "rw" || q === "en" || q === "fr") return q;
  const cookies = parseCookies(req.headers.get("cookie"));
  const c = cookies["iwacu_lang"];
  if (c === "rw" || c === "en" || c === "fr") return c;
  return "rw";
}
