import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prepareContribution } from "@/lib/learning/prepare";
import { isLearningEnabled } from "@/lib/learning/server";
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
  try {
    const { data, error } = await createSupabaseServiceClient().rpc("contribute_learning_v1", {
      p_lang: parsed.data.language,
      p_question: question,
      p_token_hash: hash(parsed.data.token),
    });
    return json({ stored: !error && data === true });
  } catch {
    return json({ stored: false }, 503);
  }
}

/** Deleting stays available even when collection has been switched off again. */
export async function DELETE(request: NextRequest) {
  if (!limiter.consume(getClientIpFromHeaders(request.headers))) return json({ deleted: false }, 429);
  const parsed = z.object({ token: Token }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ deleted: false }, 422);
  try {
    const { error } = await createSupabaseServiceClient().rpc("delete_my_learning_v1", {
      p_token_hash: hash(parsed.data.token),
    });
    return error ? json({ deleted: false }, 503) : json({ deleted: true });
  } catch {
    return json({ deleted: false }, 503);
  }
}
