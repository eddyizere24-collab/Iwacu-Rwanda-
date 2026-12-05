/**
 * src/leaders/service/office.ts
 * Section 4: "The top bar always shows the office name and level
 * (for example 'Umurenge wa ...'), small."
 */
import { COUNTRY_PLACE_CODE } from "../constants";
import type { OfficeLevel } from "../scope";
import type { PlaceProvider } from "../adapters";
import type { Lang } from "../i18n/index";

export interface OfficeIdentity {
  level: OfficeLevel;
  placeCode: string;
  /** e.g. "Umurenge wa Ikizamini 1" in rw, or the country name for igihugu. */
  displayName: string;
}

export async function getOfficeIdentity(
  placeProvider: PlaceProvider,
  session: { level: OfficeLevel; placeCode: string },
  lang: Lang,
): Promise<OfficeIdentity> {
  if (session.level === "igihugu" || session.placeCode === COUNTRY_PLACE_CODE) {
    const country = await placeProvider.getPlace(COUNTRY_PLACE_CODE);
    const name = lang === "en" ? country?.nameEn ?? country?.nameRw : country?.nameRw;
    return { level: session.level, placeCode: session.placeCode, displayName: name ?? "Igihugu" };
  }
  const place = await placeProvider.getPlace(session.placeCode);
  const name = lang === "en" ? place?.nameEn ?? place?.nameRw : place?.nameRw;
  return { level: session.level, placeCode: session.placeCode, displayName: name ?? session.placeCode };
}
