"use client";

/**
 * A province-first place browser used by the home tab and the entry flow.
 * Starts at the country (provinces + City of Kigali), then districts, sectors, cells, villages.
 * A search box is always on top and finds places at any depth inside the root.
 */
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { useLang } from "../LangContext";
import { api } from "../apiClient";
import { COUNTRY_PLACE_CODE } from "../../constants";
import type { Place } from "../../adapters";

export interface BrowserPlace {
  code: string;
  nameRw: string;
  nameEn?: string;
  level?: Place["level"] | "province";
}

type Names = Record<string, BrowserPlace>;

/** "RW-P1-D11-S1101" -> ["RW", "RW-P1", "RW-P1-D11", "RW-P1-D11-S1101"] */
export function codeChain(code: string): string[] {
  const parts = code.split("-");
  return parts.map((_, i) => parts.slice(0, i + 1).join("-"));
}

const RANK: Record<string, number> = { country: 0, province: 1, district: 2, sector: 3, cell: 4, village: 5 };

function parentCodeOf(code: string): string | null {
  const i = code.lastIndexOf("-");
  return i > 0 ? code.slice(0, i) : null;
}

function levelOfCode(code: string): BrowserPlace["level"] {
  const last = code.split("-").pop() ?? "";
  if (code === COUNTRY_PLACE_CODE) return "country";
  if (last.startsWith("P")) return "province";
  if (last.startsWith("D")) return "district";
  if (last.startsWith("S")) return "sector";
  if (last.startsWith("C")) return "cell";
  if (last.startsWith("V")) return "village";
  return undefined;
}

export function PlaceBrowser({
  rootCode,
  rootName,
  isRowActionable,
  rowNote,
  onRowAction,
  actionLabel,
  onPick,
  pickLevels,
}: {
  rootCode: string;
  rootName: string;
  /** Rows for which the small action button (e.g. "add leader") is shown. */
  isRowActionable?: (place: BrowserPlace) => boolean;
  rowNote?: (place: BrowserPlace) => string | null;
  onRowAction?: (place: BrowserPlace) => void;
  actionLabel?: string;
  /** Entry flow: tapping a place of one of these levels picks it instead of drilling into it. */
  onPick?: (place: BrowserPlace) => void;
  pickLevels?: Array<BrowserPlace["level"]>;
}) {
  const { dict, lang } = useLang();
  const [path, setPath] = useState<string[]>([rootCode]);
  const [names, setNames] = useState<Names>({ [rootCode]: { code: rootCode, nameRw: rootName, level: levelOfCode(rootCode) } });
  const [children, setChildren] = useState<BrowserPlace[] | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<BrowserPlace[] | null>(null);
  const current = path[path.length - 1]!;

  const label = (p: { nameRw: string; nameEn?: string }) => (lang === "en" ? p.nameEn : undefined) ?? p.nameRw;

  // Children of the current node (provinces at the country).
  useEffect(() => {
    let cancelled = false;
    setChildren(null);
    const url = current === COUNTRY_PLACE_CODE ? "/places/provinces" : `/places/children?parent=${encodeURIComponent(current)}`;
    api.get<BrowserPlace[]>(url).then((r) => {
      if (cancelled || !r.ok) return;
      const withLevels = r.data.map((p) => ({ ...p, level: p.level ?? levelOfCode(p.code) }));
      setChildren(withLevels);
      setNames((prev) => {
        const next = { ...prev };
        for (const p of withLevels) next[p.code] = p;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [current]);

  // Search anywhere inside the root; matching provinces are listed too.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const [found, provinces] = await Promise.all([
        api.get<BrowserPlace[]>(`/places/search?q=${encodeURIComponent(q)}&within=${encodeURIComponent(rootCode)}`),
        rootCode === COUNTRY_PLACE_CODE ? api.get<BrowserPlace[]>("/places/provinces") : Promise.resolve(null),
      ]);
      if (cancelled) return;
      const needle = q.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
      const hitProvinces =
        provinces && provinces.ok
          ? provinces.data
              .filter((p) => `${p.nameRw} ${p.nameEn ?? ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().includes(needle))
              .map((p) => ({ ...p, level: "province" as const }))
          : [];
      const maxRank = pickLevels && pickLevels.length > 0 ? Math.max(...pickLevels.map((l) => RANK[l ?? "village"] ?? 5)) : 5;
      const places = (found.ok ? found.data : []).filter((p) => (RANK[p.level ?? "village"] ?? 5) <= maxRank);
      const shownProvinces = maxRank >= 2 ? hitProvinces : [];
      setResults([...shownProvinces, ...places]);
      // Say where each hit is (its parent's name), because many places share a name.
      const parents = [...new Set(places.map((p) => parentCodeOf(p.code)).filter((c): c is string => !!c))].filter(
        (c) => c !== COUNTRY_PLACE_CODE && levelOfCode(c) !== "province",
      );
      if (parents.length > 0) {
        const looked = await api.get<Record<string, { nameRw: string; nameEn?: string } | null>>(
          `/places/by-code?codes=${parents.slice(0, 100).map(encodeURIComponent).join(",")}`,
        );
        if (!cancelled && looked.ok) {
          setNames((prev) => {
            const next = { ...prev };
            for (const [code, v] of Object.entries(looked.data)) if (v) next[code] = { code, ...v, level: levelOfCode(code) };
            return next;
          });
        }
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, rootCode]);

  function open(place: BrowserPlace) {
    setQuery("");
    if (place.level === "village") {
      // A village has nothing below it: show its cell, with the village in the list.
      const chain = codeChain(place.code).filter((c) => c.length >= rootCode.length && (c === rootCode || c.startsWith(`${rootCode}-`)));
      setPath(chain.slice(0, -1));
    } else {
      const chain = codeChain(place.code).filter((c) => c === rootCode || c.startsWith(`${rootCode}-`));
      setPath(chain);
    }
    setNames((prev) => ({ ...prev, [place.code]: place }));
    // Ancestor names (sectors, cells...) that were not loaded yet.
    const missing = codeChain(place.code).filter((c) => !names[c] && c !== COUNTRY_PLACE_CODE && levelOfCode(c) !== "province");
    if (missing.length > 0) {
      api
        .get<Record<string, { nameRw: string; nameEn?: string } | null>>(`/places/by-code?codes=${missing.map(encodeURIComponent).join(",")}`)
        .then((r) => {
          if (!r.ok) return;
          setNames((prev) => {
            const next = { ...prev };
            for (const [code, v] of Object.entries(r.data)) if (v) next[code] = { code, ...v, level: levelOfCode(code) };
            return next;
          });
        });
    }
  }

  // Province names are known once the country list has loaded.
  useEffect(() => {
    if (rootCode !== COUNTRY_PLACE_CODE) return;
    api.get<BrowserPlace[]>("/places/provinces").then((r) => {
      if (!r.ok) return;
      setNames((prev) => {
        const next = { ...prev };
        for (const p of r.data) next[p.code] = { ...p, level: "province" };
        return next;
      });
    });
  }, [rootCode]);

  function rowTap(place: BrowserPlace) {
    if (onPick && pickLevels?.includes(place.level)) onPick(place);
    else if (place.level === "village") return;
    else open(place);
  }

  const rows = results ?? children;
  const levelWord = (l: BrowserPlace["level"]) =>
    l === "district" ? dict.levels.district : l === "sector" ? dict.levels.sector : l === "cell" ? dict.levels.cell : l === "village" ? dict.levels.village : "";
  const parentLabel = (place: BrowserPlace) => {
    const parent = parentCodeOf(place.code);
    const info = parent ? names[parent] : undefined;
    return info ? label(info) : null;
  };
  const crumbs = useMemo(() => path.map((c) => names[c]), [path, names]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-3">
        <Search size={18} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={dict.home.searchPlaceholder}
          aria-label={dict.home.searchPlaceholder}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>

      {!results && (
        <div className="flex items-center gap-1 overflow-x-auto text-[13px]" aria-label="breadcrumb">
          {path.length > 1 && (
            <button
              type="button"
              onClick={() => setPath(path.slice(0, -1))}
              aria-label={dict.home.backToParent}
              className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
          )}
          {crumbs.map((c, i) => (
            <span key={path[i]} className="flex shrink-0 items-center gap-1">
              {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-muted-foreground" />}
              <button
                type="button"
                onClick={() => setPath(path.slice(0, i + 1))}
                className={`min-h-[36px] rounded-lg px-1.5 ${i === path.length - 1 ? "font-semibold text-[#20603D]" : "text-muted-foreground"}`}
              >
                {c ? label(c) : path[i]}
              </button>
            </span>
          ))}
        </div>
      )}

      {rows === null ? (
        <div className="flex flex-col gap-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-black/5" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="px-2 py-8 text-center text-[15px] text-muted-foreground">{dict.home.noPlacesHere}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((place) => {
            const actionable = isRowActionable?.(place) ?? false;
            const note = rowNote?.(place) ?? null;
            const leaf = place.level === "village" && !(onPick && pickLevels?.includes(place.level));
            return (
              <li key={place.code} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => rowTap(place)}
                  className="flex min-h-[56px] min-w-0 flex-1 items-center justify-between rounded-xl border border-border bg-card px-4 text-left"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[15px] font-semibold text-foreground">{label(place)}</span>
                    <span className="truncate text-[12px] text-muted-foreground">
                      {[levelWord(place.level), results ? parentLabel(place) : null, note].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {!leaf && <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-muted-foreground" />}
                </button>
                {actionable && onRowAction && (
                  <button
                    type="button"
                    onClick={() => onRowAction(place)}
                    aria-label={actionLabel}
                    title={actionLabel}
                    className="flex w-12 shrink-0 items-center justify-center rounded-xl bg-[#20603D] text-white"
                  >
                    <Plus size={20} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
