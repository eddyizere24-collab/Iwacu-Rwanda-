/**
 * National institutions shown in the running strip on the home page.
 * Each name opens the institution's own official website in a new tab.
 *
 * To add one: append an entry. `url` must be the institution's real website (checked by opening it).
 * Every url below was opened and confirmed to belong to that institution (2026-12-05).
 * `logo` is optional: put the official logo file the owner supplies in /public/brand/gov/ and add its path.
 * Logos are never fetched from the web or redrawn.
 */
export interface GovInstitution {
  name: string;
  url: string;
  logo?: string;
}

export const GOV_INSTITUTIONS: readonly GovInstitution[] = [
  { name: "MINALOC", url: "https://www.minaloc.gov.rw" },
  { name: "RGB", url: "https://www.rgb.rw" },
  { name: "MINICT", url: "https://www.minict.gov.rw" },
  { name: "RISA", url: "https://www.risa.gov.rw" },
  { name: "MINISANTE", url: "https://www.moh.gov.rw" },
  { name: "RSSB", url: "https://rssb.rw" },
  { name: "Irembo", url: "https://irembo.gov.rw" },
  { name: "MINEDUC", url: "https://www.mineduc.gov.rw" },
  { name: "NIDA", url: "https://www.nida.gov.rw" },
  { name: "RDB", url: "https://www.rdb.rw" },
  { name: "RRA", url: "https://www.rra.gov.rw" },
  { name: "MINAGRI", url: "https://www.minagri.gov.rw" },
  { name: "MINECOFIN", url: "https://www.minecofin.gov.rw" },
  { name: "MININFRA", url: "https://www.mininfra.gov.rw" },
  { name: "MINIJUST", url: "https://www.minijust.gov.rw" },
  { name: "MIFOTRA", url: "https://www.mifotra.gov.rw" },
  { name: "MIGEPROF", url: "https://www.migeprof.gov.rw" },
  { name: "MINEMA", url: "https://www.minema.gov.rw" },
  { name: "MINICOM", url: "https://www.minicom.gov.rw" },
  { name: "Minisitiri w'Intebe", url: "https://www.primature.gov.rw" },
  { name: "LODA", url: "https://www.loda.gov.rw" },
  { name: "RAB", url: "https://www.rab.gov.rw" },
  { name: "NISR", url: "https://www.statistics.gov.rw" },
  { name: "RURA", url: "https://www.rura.rw" },
  { name: "REG", url: "https://www.reg.rw" },
  { name: "WASAC", url: "https://www.wasac.rw" },
  { name: "Polisi y'u Rwanda", url: "https://www.police.gov.rw" },
  { name: "BNR", url: "https://www.bnr.rw" },
];
