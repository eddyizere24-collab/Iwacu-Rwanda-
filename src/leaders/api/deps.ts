/**
 * src/leaders/api/deps.ts
 * What the Next.js route files pass into every handler. In production
 * the route files build this from adapters.ts (getPlaceProvider,
 * getAssistantProvider, getEnv) and repo/postgres.ts; tests build it
 * from fixtures + repo/memory.ts instead.
 */
import type { PlaceProvider } from "../adapters";
import type { Repos } from "../service/context";
import type { AssistantProvider } from "../assistant/provider";

export interface ApiDeps {
  repos: Repos;
  placeProvider: PlaceProvider;
  sessionSecret: string;
  assistantProvider: AssistantProvider;
  /** False only for local http development; Secure is omitted from Set-Cookie when false. */
  secureCookies?: boolean;
}
