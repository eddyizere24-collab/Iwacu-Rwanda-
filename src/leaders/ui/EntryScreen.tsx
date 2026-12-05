"use client";

import { useState } from "react";
import { ChevronRight, Landmark, Building2, MapPinned, Home as HomeIcon } from "lucide-react";
import { useLang } from "./LangContext";
import { PrimaryButton } from "./components/PrimaryButton";
import { PlaceBrowser, type BrowserPlace } from "./components/PlaceBrowser";
import { api } from "./apiClient";
import { COUNTRY_PLACE_CODE } from "../constants";
import type { OfficeLevel } from "../scope";
import type { Place } from "../adapters";

type Step = "level" | "place" | "key";

const LEVEL_ROWS: { level: OfficeLevel; Icon: typeof Landmark; depth: number }[] = [
  { level: "igihugu", Icon: Landmark, depth: 0 },
  { level: "akarere", Icon: Building2, depth: 1 },
  { level: "umurenge", Icon: MapPinned, depth: 2 },
  { level: "akagari", Icon: HomeIcon, depth: 3 },
];

const PICK_LEVEL: Record<OfficeLevel, "country" | "district" | "sector" | "cell"> = {
  igihugu: "country",
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
};

const LEVEL_LABEL_KEY = {
  igihugu: "country",
  akarere: "district",
  umurenge: "sector",
  akagari: "cell",
} as const;

export function EntryScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const { dict } = useLang();
  const [step, setStep] = useState<Step>("level");
  const [level, setLevel] = useState<OfficeLevel | null>(null);
  const [trail, setTrail] = useState<Place[]>([]); // chosen ancestors, deepest last
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function chooseLevel(next: OfficeLevel) {
    setLevel(next);
    setTrail([]);
    setError(null);
    setStep(next === "igihugu" ? "key" : "place");
  }

  function placeChosen(place: BrowserPlace) {
    setTrail([{ code: place.code, level: (place.level as Place["level"]) ?? "district", nameRw: place.nameRw, nameEn: place.nameEn, parentCode: null }]);
    setStep("key");
  }

  async function submitKey() {
    setSubmitting(true);
    setError(null);
    const placeCode = trail.length > 0 ? trail[trail.length - 1]!.code : COUNTRY_PLACE_CODE;
    const result = await api.post<{ level: OfficeLevel; placeCode: string }>("/session", {
      level,
      place: placeCode,
      key,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error.message_rw);
      setKey("");
      return;
    }
    onSignedIn();
  }

  return (
    <div className="flex min-h-full flex-col bg-background">
      <div className="mx-auto w-full max-w-[480px] flex-1 overflow-y-auto px-4 pb-6 pt-8">
        <h1 className="mb-6 text-[18px] font-semibold text-foreground">Iwacu Rwanda</h1>

        {step === "level" && (
          <div>
            <p className="mb-3 text-[13px] font-semibold text-muted-foreground">{dict.auth.chooseLevel}</p>
            <div className="flex flex-col gap-2">
              {LEVEL_ROWS.map(({ level: l, Icon }) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => chooseLevel(l)}
                  className="flex h-14 min-h-[44px] items-center justify-between rounded-xl border border-border bg-card px-4"
                >
                  <span className="flex items-center gap-3">
                    <Icon size={22} aria-hidden="true" />
                    <span className="text-[15px] font-semibold text-foreground">{dict.levels[LEVEL_LABEL_KEY[l]]}</span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className="text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "place" && level && (
          <div>
            <p className="mb-3 text-[13px] font-semibold text-muted-foreground">{dict.auth.choosePlace}</p>
            <PlaceBrowser
              rootCode={COUNTRY_PLACE_CODE}
              rootName="u Rwanda"
              onPick={placeChosen}
              pickLevels={[PICK_LEVEL[level]]}
            />
          </div>
        )}

        {step === "key" && (
          <div>
            <p className="mb-3 text-[13px] font-semibold text-muted-foreground">{dict.auth.keyLabel}</p>
            <input
              inputMode="numeric"
              maxLength={6}
              value={key}
              onChange={(e) => setKey(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder={dict.auth.keyPlaceholder}
              className="mb-3 h-14 w-full rounded-xl border border-border bg-card px-4 text-center text-[20px] tracking-[0.4em] text-foreground"
            />
            {error && <p className="mb-3 text-[13px] text-red-600">{error}</p>}
            <PrimaryButton onClick={submitKey} disabled={key.length !== 6 || submitting}>
              {dict.auth.signIn}
            </PrimaryButton>
            <p className="mt-4 text-[13px] text-muted-foreground">{dict.auth.forgotKeyHint}</p>
          </div>
        )}
      </div>
    </div>
  );
}
