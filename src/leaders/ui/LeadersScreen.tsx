"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Phone, Plus, ListPlus } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { SkeletonRows, ErrorState, EmptyState } from "./components/States";
import { LeaderSheet } from "./LeaderSheet";
import { BulkImportSheet } from "./BulkImportSheet";
import { LeaderProfileSheet } from "./LeaderProfileSheet";
import { getPosition } from "../positions";
import type { Leader, LeaderLevel } from "../repo/types";

const LEVEL_FILTERS: LeaderLevel[] = ["akarere", "umurenge", "akagari", "umudugudu"];
const LEVEL_FILTER_LABEL_KEY: Record<LeaderLevel, "district" | "sector" | "cell" | "village"> = {
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
  umudugudu: "village",
};

export function LeadersScreen({
  sessionPlaceCode,
  sessionPlaceLevel,
  addAtPlaceCode,
  onConsumedAddAt,
}: {
  sessionPlaceCode: string;
  sessionPlaceLevel: LeaderLevel;
  addAtPlaceCode?: string | null;
  onConsumedAddAt?: () => void;
}) {
  const { dict } = useLang();
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LeaderLevel | "">("");
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const [placeNames, setPlaceNames] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<Leader | null>(null);
  const [sheet, setSheet] = useState<"add" | "edit" | "import" | null>(null);

  async function load() {
    setFailed(false);
    const params = new URLSearchParams({ place: sessionPlaceCode });
    if (query.trim()) params.set("q", query.trim());
    if (levelFilter) params.set("level", levelFilter);
    const result = await api.get<Leader[]>(`/leaders?${params.toString()}`);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    setLeaders(result.data);
    const codes = [...new Set(result.data.map((l) => l.placeScopeCode))].filter((c) => c !== sessionPlaceCode);
    if (codes.length > 0) {
      const namesResult = await api.get<Record<string, { nameRw: string; nameEn?: string } | null>>(
        `/places/by-code?codes=${codes.map(encodeURIComponent).join(",")}`,
      );
      if (namesResult.ok) {
        const next: Record<string, string> = {};
        for (const [code, place] of Object.entries(namesResult.data)) {
          if (place) next[code] = place.nameRw;
        }
        setPlaceNames(next);
      }
    }
  }

  useEffect(() => {
    const id = setTimeout(load, 200); // debounce search typing
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, levelFilter, sessionPlaceCode]);

  useEffect(() => {
    if (addAtPlaceCode) {
      setSheet("add");
    }
  }, [addAtPlaceCode]);

  const addPlaceCode = addAtPlaceCode ?? sessionPlaceCode;
  const addPlaceLevel = addAtPlaceCode ? guessLevelFromFilter(levelFilter) ?? sessionPlaceLevel : sessionPlaceLevel;

  function closeAddSheet() {
    setSheet(null);
    onConsumedAddAt?.();
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex flex-col gap-2 border-b border-border p-3">
        <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search size={18} aria-hidden="true" className="text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.leaders.searchPlaceholder}
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none"
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as LeaderLevel | "")}
          className="h-11 min-h-[44px] rounded-xl border border-border bg-card px-3 text-[13px] text-foreground"
        >
          <option value="">{dict.leaders.levelFilterAll}</option>
          {LEVEL_FILTERS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {dict.levels[LEVEL_FILTER_LABEL_KEY[lvl]]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto">
        {failed ? (
          <ErrorState text={dict.states.errorGeneric} onRetry={load} />
        ) : leaders === null ? (
          <SkeletonRows />
        ) : leaders.length === 0 ? (
          <EmptyState text={dict.leaders.emptyList} />
        ) : (
          <div className="flex flex-col gap-2 p-3">
            {leaders.map((leader) => (
              <LeaderRow
                key={leader.id}
                leader={leader}
                placeName={placeNames[leader.placeScopeCode]}
                onOpen={() => setSelected(leader)}
              />
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setSheet("import")}
        aria-label={dict.leaders.importTitle}
        className="fixed bottom-[9.5rem] right-4 z-30 flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#20603D] bg-white text-[#20603D] shadow-sm"
      >
        <ListPlus size={20} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setSheet("add")}
        aria-label={dict.leaders.addLeader}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#20603D] text-white shadow-sm"
      >
        <Plus size={24} aria-hidden="true" />
      </button>

      {sheet === "import" && (
        <BulkImportSheet onClose={() => setSheet(null)} onDone={load} />
      )}

      {selected && (
        <LeaderProfileSheet
          leader={selected}
          onClose={() => setSelected(null)}
          onEdit={() => setSheet("edit")}
          onEnded={() => {
            setSelected(null);
            load();
          }}
        />
      )}

      {selected && sheet === "edit" && (
        <LeaderSheet
          mode="edit"
          placeScopeCode={selected.placeScopeCode}
          placeName={placeNames[selected.placeScopeCode] ?? selected.placeScopeCode}
          placeLevel={selected.level}
          existingLeader={selected}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSelected(null);
            load();
          }}
        />
      )}

      {!selected && sheet === "add" && (
        <LeaderSheet
          mode="add"
          placeScopeCode={addPlaceCode}
          placeName={addAtPlaceCode ? placeNames[addAtPlaceCode] ?? addAtPlaceCode : dict.leaders.fieldPlace}
          placeLevel={addPlaceLevel}
          onClose={closeAddSheet}
          onSaved={load}
        />
      )}
    </div>
  );
}

function guessLevelFromFilter(filter: LeaderLevel | ""): LeaderLevel | null {
  return filter || null;
}

function LeaderRow({ leader, placeName, onOpen }: { leader: Leader; placeName?: string; onOpen: () => void }) {
  const { dict } = useLang();
  const position = getPosition(leader.positionCode);
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
      <button type="button" onClick={onOpen} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#20603D]/10 text-[13px] font-semibold text-[#20603D]">
          {leader.firstName[0]}
          {leader.lastName[0]}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] text-foreground">
            {leader.firstName} {leader.lastName}
          </span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {position ? dict.positions[position.labelKey] : leader.positionCode}
            {placeName ? ` · ${placeName}` : ""}
          </span>
        </span>
      </button>
      {leader.phone && (
        <a
          href={`tel:${leader.phone.replace(/\s/g, "")}`}
          aria-label={dict.leaders.call}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#20603D]"
        >
          <Phone size={20} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
