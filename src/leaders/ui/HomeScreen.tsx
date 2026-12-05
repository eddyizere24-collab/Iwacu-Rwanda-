"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { PlaceBrowser, type BrowserPlace } from "./components/PlaceBrowser";
import { t } from "../i18n/index";
import type { OfficeLevel } from "../scope";

interface HomeTodo {
  placesWithoutLeader: string[];
  unreadMessages: number;
}

/** The place level a person at this office adds leaders for (one below their own). */
const ADDABLE_LEVEL: Record<OfficeLevel, BrowserPlace["level"]> = {
  igihugu: "district",
  akarere: "sector",
  umurenge: "cell",
  akagari: "village",
};

export function HomeScreen({
  officeName,
  officeLevel,
  officePlaceCode,
  onAddLeaderAt,
  onOpenMessages,
}: {
  officeName: string;
  officeLevel: OfficeLevel;
  officePlaceCode: string;
  onAddLeaderAt: (placeCode: string) => void;
  onOpenMessages: () => void;
}) {
  const { dict } = useLang();
  const [todo, setTodo] = useState<HomeTodo | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.get<HomeTodo>("/home").then((r) => {
      if (!cancelled && r.ok) setTodo(r.data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const missing = new Set(todo?.placesWithoutLeader ?? []);
  const addable = ADDABLE_LEVEL[officeLevel];

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto bg-background px-4 pb-6 pt-4">
      <p className="text-[17px] font-semibold text-foreground">{t(dict.home.greeting, { officeName })}</p>

      {todo !== null && todo.unreadMessages > 0 && (
        <button
          type="button"
          onClick={onOpenMessages}
          className="flex h-14 min-h-[44px] items-center justify-between rounded-xl border border-border bg-card px-4"
        >
          <span className="flex items-center gap-3">
            <MessageCircle size={20} aria-hidden="true" className="text-[#20603D]" />
            <span className="text-[15px] text-foreground">{dict.home.unreadMessages}</span>
          </span>
          <span className="rounded-full bg-[#20603D] px-2 py-0.5 text-[11px] font-semibold text-white">{todo.unreadMessages}</span>
        </button>
      )}

      <PlaceBrowser
        rootCode={officePlaceCode}
        rootName={officeName}
        isRowActionable={(p) => p.level === addable && missing.has(p.code)}
        rowNote={(p) => (p.level === addable && todo ? (missing.has(p.code) ? dict.home.noLeaderRecorded : dict.home.leaderRecorded) : null)}
        onRowAction={(p) => onAddLeaderAt(p.code)}
        actionLabel={dict.home.tapToAdd}
      />
    </div>
  );
}
