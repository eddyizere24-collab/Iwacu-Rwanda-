import { NextRequest, NextResponse } from "next/server";
import { wakeDatabases } from "@/lib/keepalive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Called only by the scheduled jobs in vercel.json, which send CRON_SECRET. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 404 });
  }
  const results = await wakeDatabases();
  const failed = Object.values(results).includes("failed");
  if (failed) console.error("[wake] a database did not answer", results);
  else console.info("[wake]", results);
  return NextResponse.json({ results }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
