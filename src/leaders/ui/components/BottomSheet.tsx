"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useLang } from "../LangContext";

export function BottomSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { dict } = useLang();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[85vh] w-full max-w-[480px] overflow-y-auto rounded-t-2xl bg-card sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-[52px] items-center justify-between border-b border-border px-4">
          <h2 className="text-[17px] font-semibold text-foreground">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.common.close}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
