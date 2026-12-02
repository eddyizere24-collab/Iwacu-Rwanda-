/**
 * Free databases answer slowly the first time after a quiet period (0.3-0.6 s instead of 15-60 ms).
 * The home page asks for this "pre-warm" as soon as it opens, while the visitor is still waiting for the
 * phone's location, so the real lookup meets databases that are already awake. Read only, answers nothing.
 */
type Env = Record<string, string | undefined>;

/** Lets one warm-up run at a time, at most once per `cooldownMs`, so the public endpoint cannot be used to hammer the databases. */
export function createWarmGate(cooldownMs: number, now: () => number = Date.now) {
  let last = -Infinity;
  return {
    take(): boolean {
      const t = now();
      if (t - last < cooldownMs) return false;
      last = t;
      return true;
    },
  };
}

const CENTRE = { lng: 29.8, lat: -1.95, accuracy: 50 };
const options = () => ({ signal: AbortSignal.timeout(6000), cache: "no-store" as const });

export async function prewarmDatabases(env: Env = process.env): Promise<void> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const neon = env.NEON_ICYIZERE_DATABASE_URL;
  const jobs: Array<Promise<unknown>> = [];

  if (url && key) {
    const headers = { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` };
    const rpc = (name: string, body: Record<string, number>) =>
      fetch(`${url}/rest/v1/rpc/${name}`, { ...options(), method: "POST", headers, body: JSON.stringify(body) });
    jobs.push(rpc("classify_rwanda_coordinate_v2", { p_lng: CENTRE.lng, p_lat: CENTRE.lat, p_buffer_m: CENTRE.accuracy }));
    jobs.push(rpc("calculate_location_confidence_v2", { p_lng: CENTRE.lng, p_lat: CENTRE.lat, p_accuracy_m: CENTRE.accuracy }));
  }

  if (neon) {
    try {
      const host = new URL(neon).hostname;
      if (host.endsWith(".neon.tech")) {
        jobs.push(fetch(`https://${host}/sql`, {
          ...options(),
          method: "POST",
          headers: { "Content-Type": "application/json", "Neon-Connection-String": neon },
          body: JSON.stringify({
            query: "SELECT public.certainty_lookup_v1($1::double precision,$2::double precision,$3::double precision) AS r",
            params: [CENTRE.lng, CENTRE.lat, CENTRE.accuracy],
          }),
        }));
      }
    } catch { /* a bad connection string only means no warm-up */ }
  }

  await Promise.allSettled(jobs);
}
