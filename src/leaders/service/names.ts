/**
 * src/leaders/service/names.ts
 * Splits a full name written the Rwandan way into (given names, family name).
 * Official lists mostly write the FAMILY name first ("MUREBWAYIRE Alphonsine", "Ufiteyezu Jean Damascene"),
 * some write it last in capitals ("Jérôme RUTABURINGOGA"). Rules, in order:
 *  1. capitals at the END, with a non-capital start        -> family = trailing capitals
 *  2. capitals at the START                                 -> family = leading capitals
 *  3. otherwise                                             -> family = first word, given = the rest
 * A name of one word is kept whole in both parts. Pure function, no I/O.
 */
export function splitRwandanName(fullName: string): { firstName: string; lastName: string } {
  const name = fullName.replace(/\s+/g, " ").trim().replace(/\bM\.(?=[A-Za-z])/g, "M. ");
  if (!name) return { firstName: "", lastName: "" };
  if (!name.includes(" ")) return { firstName: name, lastName: name };

  const caps = "[A-Z]{2,}";
  let family: string;
  let given: string;
  if (new RegExp(`^[^ ]+( [^ ]+)* ${caps}( ${caps})*$`).test(name) && !new RegExp(`^${caps}( |$)`).test(name)) {
    family = name.match(new RegExp(`((?: ${caps})+)$`))![1]!.trim();
    given = name.slice(0, name.length - family.length).trim();
  } else if (new RegExp(`^(${caps} +)+[^ ]`).test(name)) {
    family = name.match(new RegExp(`^((?:${caps} +)+)`))![1]!.trim();
    given = name.slice(family.length).trim();
  } else {
    family = name.split(" ")[0]!;
    given = name.slice(family.length).trim();
  }
  return { firstName: titleCase(given), lastName: family };
}

function titleCase(value: string): string {
  return value
    .split(" ")
    .map((w) => (w.length > 0 && /^[a-zà-ÿ]/.test(w) ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(" ")
    .replace(/\bDe\b/g, "De");
}
