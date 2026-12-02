/**
 * Daily "wake" requests so that free database projects are not paused for
 * inactivity. Read only. Add a new database here when one is connected.
 */
type Env = Record<string, string | undefined>;
export type WakeResult = "ok" | "failed" | "not_configured";

const ROUNDS = 3;

async function repeat(request: () => Promise<Response>): Promise<WakeResult> {
  try {
    for (let i = 0; i < ROUNDS; i += 1) {
      if (!(await request()).ok) return "failed";
    }
    return "ok";
  } catch {
    return "failed";
  }
}

const options = () => ({ signal: AbortSignal.timeout(8000), cache: "no-store" as const });
const keyHeaders = (key: string) => ({ apikey: key, Authorization: `Bearer ${key}` });

export async function wakeDatabases(env: Env = process.env): Promise<Record<"main" | "neon" | "spare", WakeResult>> {
  const mainUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const mainKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const spareUrl = env.IWACU_SPARE_SUPABASE_URL;
  const spareKey = env.IWACU_SPARE_SUPABASE_ANON_KEY;
  const neonUrl = env.NEON_ICYIZERE_DATABASE_URL;

  const main = mainUrl && mainKey
    ? repeat(() => fetch(`${mainUrl}/rest/v1/places?select=id&limit=1`, { ...options(), headers: keyHeaders(mainKey) }))
    : Promise.resolve<WakeResult>("not_configured");

  // The spare project may be empty, so ask for its storage buckets: always a database read.
  const spare = spareUrl && spareKey
    ? repeat(() => fetch(`${spareUrl}/storage/v1/bucket`, { ...options(), headers: keyHeaders(spareKey) }))
    : Promise.resolve<WakeResult>("not_configured");

  let neon: Promise<WakeResult> = Promise.resolve("not_configured");
  if (neonUrl) {
    neon = repeat(() => {
      const host = new URL(neonUrl).hostname;
      if (!host.endsWith(".neon.tech")) throw new Error("not a Neon host");
      return fetch(`https://${host}/sql`, {
        ...options(),
        method: "POST",
        headers: { "Content-Type": "application/json", "Neon-Connection-String": neonUrl },
        body: JSON.stringify({ query: "SELECT 1", params: [] }),
      });
    });
  }

  const [a, b, c] = await Promise.all([main, neon, spare]);
  return { main: a, neon: b, spare: c };
}
