import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prepareContribution } from "@/lib/learning/prepare";
import { isLearningEnabled } from "@/lib/learning/server";
import { LEARNING_SQL, learningQuery } from "@/lib/learning/store";
import { createIpRateLimiter, getClientIpFromHeaders } from "@/lib/locate-protection";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The IP address is used only in memory for rate limiting; it is never stored or logged.
const limiter = createIpRateLimiter({ limit: 20, windowMs: 60_000 });
const Token = z.string().regex(/^[0-9a-f]{48}$/);
const Contribution = z.object({
  consent: z.literal(true),
  question: z.string().min(1).max(500),
  language: z.enum(["rw", "en", "fr"]),
  token: Token,
});

const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function GET() {
  return json({ enabled: isLearningEnabled() });
}

export async function POST(request: NextRequest) {
  if (!isLearningEnabled()) return json({ stored: false }, 503);
  if (!limiter.consume(getClientIpFromHeaders(request.headers))) return json({ stored: false }, 429);
  const parsed = Contribution.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ stored: false }, 422);
  const question = prepareContribution(parsed.data.question);
  if (!question) return json({ stored: false });
  const saved = await learningQuery(LEARNING_SQL.contribute, [parsed.data.language, question, hash(parsed.data.token)]);
  if (!saved.ok) return json({ stored: false }, 503);
  return json({ stored: saved.value === true });
}

/** Deleting stays available even when collection has been switched off again. */
export async function DELETE(request: NextRequest) {
  if (!limiter.consume(getClientIpFromHeaders(request.headers))) return json({ deleted: false }, 429);
  const parsed = z.object({ token: Token }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ deleted: false }, 422);
  const tokenHash = hash(parsed.data.token);
  // Older entries are still in the main database, so both places are cleared.
  const removed = await learningQuery(LEARNING_SQL.deleteMine, [tokenHash]);
  try {
    const { error } = await createSupabaseServiceClient().rpc("delete_my_learning_v1", { p_token_hash: tokenHash });
    return removed.ok && !error ? json({ deleted: true }) : json({ deleted: false }, 503);
  } catch {
    return json({ deleted: false }, 503);
  }
}
