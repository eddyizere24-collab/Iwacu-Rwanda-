"use client";

import { useEffect, useState } from "react";
import { ChevronRight, KeyRound, Check, Plus } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { SkeletonRows, ErrorState, EmptyState } from "./components/States";
import { KeySheet } from "./KeySheet";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton } from "./components/PrimaryButton";
import { useToast } from "./ToastContext";
import type { Place } from "../adapters";

interface AreaChild {
  place: Place;
  hasLeader: boolean | null;
}
interface AreaView {
  parent: Place;
  children: AreaChild[];
}

export function MyAreaScreen({ sessionPlaceCode }: { sessionPlaceCode: string }) {
  const { dict } = useLang();
  const [trail, setTrail] = useState<Place[]>([]); // breadcrumb, root (session's own place) first
  const [view, setView] = useState<AreaView | null>(null);
  const [failed, setFailed] = useState(false);
  const [keySheetFor, setKeySheetFor] = useState<Place | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);

  const currentCode = trail.length > 0 ? trail[trail.length - 1]!.code : sessionPlaceCode;

  async function load(parentCode: string) {
    setFailed(false);
    setView(null);
    const result = await api.get<AreaView>(`/area?parent=${encodeURIComponent(parentCode)}`);
    if (result.ok) setView(result.data);
    else setFailed(true);
  }

  useEffect(() => {
    load(currentCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCode]);

  function drillInto(place: Place) {
    setTrail((t) => [...t, place]);
  }
  function jumpTo(index: number) {
    setTrail((t) => t.slice(0, index));
  }

  const atCellLevel = view?.parent.level === "cell";
  const canResetChildKeys = currentCode === sessionPlaceCode;

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex items-center gap-1 overflow-x-auto border-b border-border px-3 py-2 text-[13px]">
        <button
          type="button"
          onClick={() => jumpTo(0)}
          className="min-h-[44px] shrink-0 rounded-lg px-2 font-semibold text-[#20603D]"
        >
          {dict.myArea.breadcrumbHome}
        </button>
        {trail.map((p, i) => (
          <span key={p.code} className="flex shrink-0 items-center gap-1">
            <span className="text-muted-foreground" aria-hidden="true">
              /
            </span>
            <button type="button" onClick={() => jumpTo(i + 1)} className="min-h-[44px] rounded-lg px-2 text-foreground">
              {p.nameRw}
            </button>
          </span>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {failed ? (
          <ErrorState text={dict.states.errorGeneric} onRetry={() => load(currentCode)} />
        ) : view === null ? (
          <SkeletonRows />
        ) : view.children.length === 0 ? (
          <EmptyState text={dict.myArea.emptyChildren} />
        ) : (
          <div className="flex flex-col gap-2">
            {view.children.map((child) => (
              <div key={child.place.code} className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <button
                  type="button"
                  onClick={() => child.place.level !== "village" && drillInto(child.place)}
                  className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between text-left"
                >
                  <span className="min-w-0 truncate text-[15px] text-foreground">{child.place.nameRw}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {child.hasLeader !== null && (
                      <span
                        role="img"
                        aria-label={child.hasLeader ? dict.myArea.statusHasLeader : dict.myArea.statusNoLeader}
                        title={child.hasLeader ? dict.myArea.statusHasLeader : dict.myArea.statusNoLeader}
                        className={`flex h-5 w-5 items-center justify-center rounded-full ${
                          child.hasLeader ? "bg-[#20603D] text-white" : "border border-border bg-transparent"
                        }`}
                      >
                        {child.hasLeader && <Check size={12} aria-hidden="true" />}
                      </span>
                    )}
                    {child.place.level !== "village" && (
                      <ChevronRight size={18} aria-hidden="true" className="text-muted-foreground" />
                    )}
                  </span>
                </button>
                {child.place.level !== "country" && child.place.level !== "village" && (
                  <button
                    type="button"
                    onClick={() => setKeySheetFor(child.place)}
                    aria-label={dict.myArea.keyIconHint}
                    className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground"
                  >
                    <KeyRound size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {atCellLevel && (
        <button
          type="button"
          onClick={() => setRegisterOpen(true)}
          aria-label={dict.myArea.registerVillage}
          className="fixed bottom-[13rem] right-4 z-30 flex h-14 w-14 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#20603D] text-white shadow-sm"
        >
          <Plus size={24} aria-hidden="true" />
        </button>
      )}

      {keySheetFor && (
        <KeySheet
          placeCode={keySheetFor.code}
          placeName={keySheetFor.nameRw}
          canReset={canResetChildKeys}
          onClose={() => setKeySheetFor(null)}
        />
      )}

      {registerOpen && view && (
        <RegisterVillageSheet
          cellCode={view.parent.code}
          onClose={() => setRegisterOpen(false)}
          onRegistered={() => load(currentCode)}
        />
      )}
    </div>
  );
}

function RegisterVillageSheet({
  cellCode,
  onClose,
  onRegistered,
}: {
  cellCode: string;
  onClose: () => void;
  onRegistered: () => void;
}) {
  const { dict } = useLang();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    setError(null);
    const result = await api.post("/villages", { cellScopeCode: cellCode, nameKiny: name.trim() });
    setSaving(false);
    if (!result.ok) {
      setError(result.error.message_rw);
      return;
    }
    showToast(dict.leaders.savedToast);
    onRegistered();
    onClose();
  }

  return (
    <BottomSheet title={dict.myArea.registerVillage} onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={dict.myArea.villageNamePlaceholder}
          className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[15px] text-foreground"
        />
        {error && <p className="text-[13px] text-red-600">{error}</p>}
        <PrimaryButton type="submit" disabled={saving || !name.trim()}>
          {dict.common.save}
        </PrimaryButton>
      </form>
    </BottomSheet>
  );
}
