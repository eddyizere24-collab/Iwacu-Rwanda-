"use client";

import { useState } from "react";
import { MoreVertical } from "lucide-react";
import { useLang } from "./LangContext";
import type { Lang } from "../i18n/index";
import type { OfficeLevel } from "../scope";

const LEVEL_LABEL_KEY: Record<OfficeLevel, "country" | "district" | "sector" | "cell"> = {
  igihugu: "country",
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
};

export function TopBar({
  officeName,
  level,
  onSignOut,
}: {
  officeName: string;
  level: OfficeLevel;
  onSignOut: () => void;
}) {
  const { dict, lang, setLang } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const levelLabel = dict.levels[LEVEL_LABEL_KEY[level]];

  return (
    <header className="relative flex h-[52px] items-center justify-between border-b border-border bg-card px-3 lg:px-0">
      <div className="mx-auto flex h-full w-full max-w-[1100px] items-center justify-between lg:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[16px] font-semibold text-foreground">{officeName}</span>
          <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {levelLabel}
          </span>
        </div>
        <button
          type="button"
          aria-label={dict.topbar.menuLanguage}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
        >
          <MoreVertical size={22} aria-hidden="true" />
        </button>
      </div>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-2 top-[52px] z-40 w-48 rounded-xl border border-border bg-card p-1 shadow-sm"
        >
          <div className="px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground">
            {dict.topbar.menuLanguage}
          </div>
          {(["rw", "en"] as Lang[]).map((candidate) => (
            <button
              key={candidate}
              role="menuitemradio"
              aria-checked={lang === candidate}
              onClick={() => {
                setLang(candidate);
                setMenuOpen(false);
              }}
              className="flex h-11 min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-[15px]"
            >
              <span>{candidate === "rw" ? "Kinyarwanda" : "English"}</span>
              {lang === candidate && <span aria-hidden="true">✓</span>}
            </button>
          ))}
          <div className="my-1 border-t border-border" />
          <button
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onSignOut();
            }}
            className="flex h-11 min-h-[44px] w-full items-center rounded-lg px-3 text-left text-[15px] text-red-600"
          >
            {dict.topbar.menuSignOut}
          </button>
        </div>
      )}
    </header>
  );
}
