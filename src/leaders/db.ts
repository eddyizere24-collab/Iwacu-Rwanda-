/**
 * src/leaders/db.ts
 *
 * Section 11: "The site talks to Neon over its HTTP SQL endpoint with
 * plain fetch (no driver)." This is the ONE function all SQL goes
 * through, so it can be mocked in tests. Only repo/postgres.ts calls
 * this — never a UI component, never an api/ handler directly.
 *
 * Note (from the brief): bigint/numeric columns come back as STRINGS;
 * jsonb may come back as a string or an object. repo/postgres.ts is
 * responsible for normalizing both before handing rows to callers.
 */
import { getEnv } from "./adapters";

export interface SqlResult<T = Record<string, unknown>> {
  rows: T[];
}

export async function sql<T = Record<string, unknown>>(query: string, params: unknown[] = []): Promise<SqlResult<T>> {
  const databaseUrl = getEnv().databaseUrl();
  if (!databaseUrl) {
    throw new Error(
      "LEADERS_DATABASE_URL is not configured. PostgresRepo cannot run without it " +
        "(use MemoryRepo for local development and tests instead).",
    );
  }
  const host = new URL(databaseUrl).hostname; // *.neon.tech

  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": databaseUrl,
    },
    body: JSON.stringify({ query, params }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Leaders DB query failed: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as { rows: T[] };
  return { rows: data.rows };
}
