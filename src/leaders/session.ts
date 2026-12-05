/**
 * src/leaders/session.ts
 *
 * Section 4 "Session": after a correct key the server sets a signed,
 * httpOnly, SameSite=Lax cookie (HMAC-SHA256 with LEADERS_SESSION_SECRET)
 * containing level, place code and issue time; lifetime 12 hours.
 * No Supabase Auth, no third-party auth, no database-backed session
 * table — the cookie itself is the session.
 *
 * This file only signs/verifies tokens and builds Set-Cookie header
 * values; the api/ layer is what actually reads/writes cookies on a
 * Request/Response.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { OfficeLevel } from "./scope";

export const SESSION_COOKIE_NAME = "iwacu_leaders_session";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface SessionPayload {
  level: OfficeLevel;
  placeCode: string;
  issuedAt: number; // epoch ms
}

function base64url(input: Buffer): string {
  return input.toString("base64url");
}

function sign(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

/** Builds the signed token value to store in the cookie: "<payload>.<signature>". */
export function createSessionToken(payload: SessionPayload, secret: string): string {
  const payloadB64 = base64url(Buffer.from(JSON.stringify(payload), "utf8"));
  const sig = sign(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

/** Verifies signature and expiry. Returns the payload if valid, otherwise null. Never throws. */
export function verifySessionToken(token: string, secret: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = sign(payloadB64, secret);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isSessionPayload(payload)) return null;
  if (Date.now() - payload.issuedAt > SESSION_TTL_MS) return null;
  return payload;
}

function isSessionPayload(value: unknown): value is SessionPayload {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v["level"] === "igihugu" || v["level"] === "akarere" || v["level"] === "umurenge" || v["level"] === "akagari") &&
    typeof v["placeCode"] === "string" &&
    typeof v["issuedAt"] === "number"
  );
}

/** Set-Cookie header value for a successful sign-in. `secure` should be true outside local http dev. */
export function buildSessionCookieHeader(token: string, secure = true): string {
  const maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

/** Set-Cookie header value that clears the session (sign out). */
export function buildClearSessionCookieHeader(secure = true): string {
  const parts = [`${SESSION_COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
