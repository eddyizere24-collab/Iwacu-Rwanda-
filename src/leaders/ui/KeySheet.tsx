"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton } from "./components/PrimaryButton";
import { useLang } from "./LangContext";
import { useToast } from "./ToastContext";
import { api } from "./apiClient";

export function KeySheet({
  placeCode,
  placeName,
  canReset,
  onClose,
}: {
  placeCode: string;
  placeName: string;
  canReset: boolean;
  onClose: () => void;
}) {
  const { dict } = useLang();
  const { showToast } = useToast();
  const [keyValue, setKeyValue] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    api.get<{ keyValue: string | null }>(`/keys?place=${encodeURIComponent(placeCode)}`).then((result) => {
      if (result.ok) setKeyValue(result.data.keyValue);
    });
  }, [placeCode]);

  async function copy() {
    if (!keyValue) return;
    try {
      await navigator.clipboard.writeText(keyValue);
      showToast(dict.common.copied);
    } catch {
      // clipboard unavailable — silently ignore, the key is still visible on screen
    }
  }

  async function regenerate() {
    if (typeof window !== "undefined" && !window.confirm(dict.keys.changeKeyConfirm)) return;
    setResetting(true);
    const result = await api.post<{ keyValue: string }>("/keys/reset", { place: placeCode });
    setResetting(false);
    if (result.ok) {
      setKeyValue(result.data.keyValue);
      showToast(dict.keys.resetDoneToast);
    }
  }

  return (
    <BottomSheet title={dict.keys.sheetTitle} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[13px] text-muted-foreground">{placeName}</p>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-[20px] font-semibold tracking-[0.3em] text-foreground">{keyValue ?? "······"}</span>
          <button
            type="button"
            onClick={copy}
            disabled={!keyValue}
            aria-label={dict.common.copy}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#20603D]"
          >
            <Copy size={20} aria-hidden="true" />
          </button>
        </div>
        {canReset && (
          <PrimaryButton onClick={regenerate} disabled={resetting}>
            {dict.keys.changeKey}
          </PrimaryButton>
        )}
      </div>
    </BottomSheet>
  );
}
