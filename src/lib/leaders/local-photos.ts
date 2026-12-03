/**
 * Photos of district mayors that the owner supplied himself (files in /public/leaders).
 * A photo is shown only while the leader on the card is still the person named here, so a new mayor never
 * appears with the previous mayor's picture. Never link photos from other websites.
 */
export type LocalUnitPhoto = { scope: string; name: string; photo: string; thumb: string };

export const LOCAL_UNIT_PHOTOS: readonly LocalUnitPhoto[] = [
  { scope: "RW-P1-D12", name: "Bayasese Bernard", photo: "/leaders/gasabo-mayor.jpg", thumb: "/leaders/gasabo-mayor-thumb.jpg" },
  { scope: "RW-P1-D11", name: "Ingangare Alexis", photo: "/leaders/nyarugenge-mayor.jpg", thumb: "/leaders/nyarugenge-mayor-thumb.jpg" },
  { scope: "RW-P1-D13", name: "Mutsinzi Antoine", photo: "/leaders/kicukiro-mayor.jpg", thumb: "/leaders/kicukiro-mayor-thumb.jpg" },
];

/** Same person whatever the order or capital letters ("Antoine MUTSINZI" = "Mutsinzi Antoine"). */
function nameKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean).sort().join(" ");
}

export function localPhotoFor(scopeCode: string | null | undefined, displayName: string | null | undefined): LocalUnitPhoto | null {
  if (!scopeCode || !displayName) return null;
  const key = nameKey(displayName);
  return LOCAL_UNIT_PHOTOS.find((item) => item.scope === scopeCode && nameKey(item.name) === key) ?? null;
}
