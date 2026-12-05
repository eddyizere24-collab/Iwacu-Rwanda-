/**
 * src/app/api/abayobozi/_deps.ts
 * The only place the thin route files assemble real dependencies.
 * Swap createPostgresRepos() here if the integrator wants a different
 * backing store — nothing in src/leaders needs to change.
 */
import { getPlaceProvider, getAssistantProvider, getEnv } from "@/leaders/adapters";
import { createPostgresRepos } from "@/leaders/repo/postgres";
import type { ApiDeps } from "@/leaders/api/deps";

export function buildDeps(): ApiDeps {
  return {
    repos: createPostgresRepos(),
    placeProvider: getPlaceProvider(),
    sessionSecret: getEnv().sessionSecret(),
    assistantProvider: getAssistantProvider(),
    secureCookies: process.env.NODE_ENV === "production",
  };
}
