/**
 * National institutions shown in the running strip on the home page.
 * Each name opens the institution's own official website in a new tab.
 *
 * To add one: append an entry. `url` must be the institution's real website (checked by opening it).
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
];
