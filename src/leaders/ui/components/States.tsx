"use client";

import type { ReactNode } from "react";
import { useLang } from "../LangContext";

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2 p-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-black/5" />
      ))}
    </div>
  );
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <p className="text-[15px] text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

export function ErrorState({ text, onRetry }: { text: string; onRetry: () => void }) {
  const { dict } = useLang();
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <p className="text-[15px] text-muted-foreground">{text}</p>
      <button
        type="button"
        onClick={onRetry}
        className="h-11 min-h-[44px] rounded-xl border border-border px-4 text-[15px] font-semibold"
      >
        {dict.states.errorRetry}
      </button>
    </div>
  );
}

export function OfflineNote() {
  const { dict } = useLang();
  return <p className="border-t border-border px-4 py-2 text-[13px] text-muted-foreground">{dict.states.offlineNote}</p>;
}
