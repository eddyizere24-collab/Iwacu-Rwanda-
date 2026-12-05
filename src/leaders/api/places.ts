/**
 * src/leaders/api/places.ts
 * Section 13: "Places: GET /places/children?parent= · GET /places/search?q="
 * No session required — section 4's entry flow browses these places
 * BEFORE the person is signed in (choosing level then place then key).
 * The place tree itself is non-sensitive reference data.
 */
import { jsonOk, jsonErr } from "./http";
import type { ApiDeps } from "./deps";

export async function getPlaceChildren(req: Request, deps: ApiDeps): Promise<Response> {
  const url = new URL(req.url);
  const parent = url.searchParams.get("parent");
  if (!parent) {
    return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'parent'.", messageEn: "Missing 'parent'." });
  }
  const children = await deps.placeProvider.listChildren(parent);
  return jsonOk(children);
}

/** Small addition beyond section 13's suggested list: resolves place codes to names for list rows (e.g. a leader's place). */
export async function getPlacesByCode(req: Request, deps: ApiDeps): Promise<Response> {
  const url = new URL(req.url);
  const codesParam = url.searchParams.get("codes");
  if (!codesParam) {
    return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'codes'.", messageEn: "Missing 'codes'." });
  }
  const codes = [...new Set(codesParam.split(",").map((c) => c.trim()).filter(Boolean))].slice(0, 100);
  const places = await Promise.all(codes.map((code) => deps.placeProvider.getPlace(code)));
  const byCode: Record<string, { nameRw: string; nameEn?: string } | null> = {};
  codes.forEach((code, i) => {
    const place = places[i];
    byCode[code] = place ? { nameRw: place.nameRw, nameEn: place.nameEn } : null;
  });
  return jsonOk(byCode);
}

export async function getPlaceSearch(req: Request, deps: ApiDeps): Promise<Response> {
  const url = new URL(req.url);
  const q = url.searchParams.get("q");
  const within = url.searchParams.get("within") ?? "RW";
  if (!q) {
    return jsonErr({ code: "validation_failed", messageRw: "Ushaka 'q'.", messageEn: "Missing 'q'." });
  }
  const results = await deps.placeProvider.search(q, within, 20);
  return jsonOk(results);
}

/** The provinces (incl. the City of Kigali) to start browsing from. Reference data, no session needed. */
export async function getPlaceProvinces(_req: Request, deps: ApiDeps): Promise<Response> {
  const provinces = deps.placeProvider.listProvinces ? await deps.placeProvider.listProvinces() : [];
  return jsonOk(provinces);
}
