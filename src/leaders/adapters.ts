/**
 * src/leaders/adapters.ts
 *
 * THE ONLY FILE IN THIS MODULE ALLOWED TO KNOW ABOUT THE REST OF THE SITE.
 *
 * The integrator (the Claude that works on the live site) replaces the
 * BODIES of the functions below to connect real place data, the real
 * environment/secrets, and the real language model. The SIGNATURES must
 * never change — every other file in src/leaders depends only on these
 * types and functions, never on anything else outside this module.
 *
 * Shipped defaults (used in development and in all tests):
 *   - getPlaceProvider() -> a provider backed by the fictional fixture
 *     tree in fixtures/places.ts
 *   - getAssistantProvider() -> the deterministic StubProvider
 *   - Env reads from process.env with safe fallbacks for local dev only
 */

import { NisrPlaceProvider } from "./places/nisrPlaces";
import { StubProvider } from "./assistant/stub";
import type { AssistantProvider } from "./assistant/provider";

/** An administrative place in the Iwacu Rwanda place tree. */
export interface Place {
  code: string;
  level: "country" | "district" | "sector" | "cell" | "village";
  nameRw: string;
  nameEn?: string;
  parentCode: string | null;
}

/**
 * Supplies the real administrative place tree (country -> district ->
 * sector -> cell -> village). This module never stores place master
 * data itself — it always asks the PlaceProvider.
 */
export interface PlaceProvider {
  getPlace(code: string): Promise<Place | null>;
  /** For 'RW' (country) this returns the 30 districts. */
  listChildren(parentCode: string): Promise<Place[]>;
  /** Root (country) first, immediate parent last. Empty for the country itself. */
  getAncestors(code: string): Promise<Place[]>;
  search(query: string, withinCode: string, limit?: number): Promise<Place[]>;
  /** Optional: the provinces (a browsing step only). When present, listChildren(<province code>) returns its districts. */
  listProvinces?(): Promise<Array<{ code: string; nameRw: string; nameEn?: string }>>;
}

/** Secrets and configuration this module needs, never read directly from process.env elsewhere. */
export interface Env {
  databaseUrl(): string;
  sessionSecret(): string;
}

class DevEnv implements Env {
  databaseUrl(): string {
    return process.env["LEADERS_DATABASE_URL"] ?? "";
  }
  sessionSecret(): string {
    // Development-only fallback so the module runs without secrets configured.
    // The integrator MUST set LEADERS_SESSION_SECRET in production.
    return process.env["LEADERS_SESSION_SECRET"] ?? "dev-only-insecure-secret-change-me";
  }
}

let placeProviderSingleton: PlaceProvider | null = null;
let assistantProviderSingleton: AssistantProvider | null = null;
let envSingleton: Env | null = null;

/** The real NISR place tree (src/leaders/places). Tests inject the fixture tree through setProvidersForTest. */
export function getPlaceProvider(): PlaceProvider {
  if (!placeProviderSingleton) {
    placeProviderSingleton = new NisrPlaceProvider();
  }
  return placeProviderSingleton;
}

/** Default: the deterministic StubProvider. The integrator swaps this for the real language model. */
export function getAssistantProvider(): AssistantProvider {
  if (!assistantProviderSingleton) {
    assistantProviderSingleton = new StubProvider();
  }
  return assistantProviderSingleton;
}

export function getEnv(): Env {
  if (!envSingleton) {
    envSingleton = new DevEnv();
  }
  return envSingleton;
}

/** Test-only: lets tests inject fakes without touching the singletons above. */
export function setProvidersForTest(opts: {
  place?: PlaceProvider;
  assistant?: AssistantProvider;
  env?: Env;
}): void {
  if (opts.place) placeProviderSingleton = opts.place;
  if (opts.assistant) assistantProviderSingleton = opts.assistant;
  if (opts.env) envSingleton = opts.env;
}
