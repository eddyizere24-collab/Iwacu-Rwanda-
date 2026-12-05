import { createMemoryRepos } from "../repo/memory";
import { FixturePlaceProvider } from "../fixtures/places";
import { ensureNationalKeySeeded } from "../keys";
import type { ServiceContext } from "../service/context";
import type { OfficeLevel } from "../scope";

export function freshWorld() {
  const repos = createMemoryRepos();
  const placeProvider = new FixturePlaceProvider();
  return { repos, placeProvider };
}

export function makeCtx(
  world: ReturnType<typeof freshWorld>,
  level: OfficeLevel,
  placeCode: string,
): ServiceContext {
  return { session: { level, placeCode }, repos: world.repos, placeProvider: world.placeProvider };
}

export async function seedNationalKey(world: ReturnType<typeof freshWorld>, value = "000000") {
  await ensureNationalKeySeeded(world.repos.keys, value);
}

// Fixture place codes (must match fixtures/places.ts exactly).
export const RW = "RW";
export const D11 = "RW-P1-D11";
export const D12 = "RW-P1-D12";
export const S1101 = "RW-P1-D11-S1101";
export const S1102 = "RW-P1-D11-S1102";
export const S1201 = "RW-P1-D12-S1201";
export const C110101 = "RW-P1-D11-S1101-C110101";
export const C110102 = "RW-P1-D11-S1101-C110102";
export const C120101 = "RW-P1-D12-S1201-C120101";
export const V11010101 = "RW-P1-D11-S1101-C110101-V11010101";
