/**
 * New opt-in learning entries live in the separate Neon database, so nothing more
 * is added to the main database. Same HTTP SQL endpoint as the certainty lookup.
 * Every query returns one jsonb column named "r". Server only.
 */
type Env = Record<string, string | undefined>;

export async function learningQuery(
  query: string,
  params: unknown[],
  env: Env = process.env,
): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const connectionString = env.NEON_ICYIZERE_DATABASE_URL;
  if (!connectionString) return { ok: false };
  try {
    const host = new URL(connectionString).hostname;
    if (!host.endsWith(".neon.tech")) return { ok: false };
    const res = await fetch(`https://${host}/sql`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Neon-Connection-String": connectionString },
      body: JSON.stringify({ query, params }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false };
    const body = (await res.json()) as { rows?: Array<{ r?: unknown }> };
    const value = body.rows?.[0]?.r;
    return { ok: true, value: typeof value === "string" ? JSON.parse(value) : value ?? null };
  } catch {
    return { ok: false };
  }
}

export const LEARNING_SQL = {
  contribute: "SELECT to_jsonb(public.contribute_learning_v1($1::text,$2::text,$3::text)) AS r",
  deleteMine:
    "WITH d AS (DELETE FROM public.learning_contributions WHERE token_hash = $1::text RETURNING 1) SELECT to_jsonb(count(*)) AS r FROM d",
  list: "SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY t.created_at), '[]'::jsonb) AS r FROM (SELECT id, lang, question, status, created_at FROM public.learning_contributions WHERE status = $1::text ORDER BY created_at LIMIT 200) t",
  approve:
    "WITH u AS (UPDATE public.learning_contributions SET status = 'approved', reviewed_at = now() WHERE id = $1::bigint RETURNING 1) SELECT to_jsonb(count(*) > 0) AS r FROM u",
  reject:
    "WITH d AS (DELETE FROM public.learning_contributions WHERE id = $1::bigint RETURNING 1) SELECT to_jsonb(count(*) > 0) AS r FROM d",
} as const;
