import { NextResponse } from "next/server";
import { createWarmGate, prewarmDatabases } from "@/lib/prewarm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

const gate = createWarmGate(20_000);

/** Public and harmless: wakes the databases for the next real lookup. Says nothing about them. */
export async function GET() {
  if (gate.take()) await prewarmDatabases();
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
