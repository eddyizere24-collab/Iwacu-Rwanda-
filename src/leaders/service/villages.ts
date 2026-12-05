/**
 * src/leaders/service/villages.ts
 * Section 6 "Aho nyobora": "At cell level the list is the villages,
 * with Andika umudugudu to register a village name."
 */
import { canAct } from "../scope";
import { ok, err, type ServiceContext, type ServiceResult } from "./context";
import type { VillageRecord } from "../repo/types";

export async function listVillages(ctx: ServiceContext, cellScopeCode: string): Promise<ServiceResult<VillageRecord[]>> {
  if (!canAct(ctx.session, cellScopeCode)) {
    return err("forbidden", "Ntabwo wemerewe kureba iyi midugudu.", "You're not allowed to view these villages.");
  }
  const place = await ctx.placeProvider.getPlace(cellScopeCode);
  if (!place || place.level !== "cell") {
    return err("invalid_place", "Aka gace ntago ari Akagari.", "That place is not a cell.");
  }
  const villages = await ctx.repos.villages.listByCell(cellScopeCode);
  return ok(villages);
}

export async function registerVillage(
  ctx: ServiceContext,
  cellScopeCode: string,
  nameKiny: string,
  villageScopeCode: string | null = null,
): Promise<ServiceResult<VillageRecord>> {
  if (!canAct(ctx.session, cellScopeCode)) {
    return err("forbidden", "Ntabwo wemerewe kongeraho umudugudu aha.", "You're not allowed to add a village here.");
  }
  const place = await ctx.placeProvider.getPlace(cellScopeCode);
  if (!place || place.level !== "cell") {
    return err("invalid_place", "Aka gace ntago ari Akagari.", "That place is not a cell.");
  }
  const trimmed = nameKiny.trim();
  if (!trimmed) {
    return err("validation_failed", "Andika izina ry'umudugudu.", "Enter the village name.");
  }
  try {
    const created = await ctx.repos.villages.create(cellScopeCode, trimmed, villageScopeCode);
    return ok(created);
  } catch {
    return err("duplicate_village", "Uyu mudugudu asanzwe wanditswe.", "This village is already registered.");
  }
}
