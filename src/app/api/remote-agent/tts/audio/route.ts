import { NextRequest, NextResponse } from "next/server";
import { createIpRateLimiter, getClientIpFromHeaders } from "@/lib/locate-protection";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

// Hands the finished voice file to the phone from our own address, so the browser may make it louder
// before playing it. It only ever fetches from the voice provider; no text or microphone audio passes here.
const PINDO_AUDIO_BUCKET = "pindo-ai-api-generated.s3.af-south-1.amazonaws.com";
const MAX_BYTES = 4_000_000;
const ipLimiter = createIpRateLimiter({ limit: 60, windowMs: 60_000 });

function providerAudioUrl(value: string | null): URL | null {
  if (!value || value.length > 2000) return null;
  try {
    const url = new URL(value);
    const trusted = url.hostname === "pindo.io" || url.hostname.endsWith(".pindo.io") || url.hostname === PINDO_AUDIO_BUCKET;
    return url.protocol === "https:" && trusted && !url.port && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  if (!ipLimiter.consume(getClientIpFromHeaders(request.headers))) {
    return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  }
  const source = providerAudioUrl(request.nextUrl.searchParams.get("src"));
  if (!source) return NextResponse.json({ error: "INVALID_SOURCE" }, { status: 400 });

  try {
    const response = await fetch(source, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(9_000) });
    if (!response.ok) return NextResponse.json({ error: "AUDIO_UNAVAILABLE" }, { status: 502 });
    if (Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) {
      return NextResponse.json({ error: "AUDIO_TOO_LARGE" }, { status: 502 });
    }
    const audio = await response.arrayBuffer();
    if (audio.byteLength > MAX_BYTES) return NextResponse.json({ error: "AUDIO_TOO_LARGE" }, { status: 502 });
    return new NextResponse(audio, {
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[remote-agent/tts/audio] exception", error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: "AUDIO_UNAVAILABLE" }, { status: 502 });
  }
}
