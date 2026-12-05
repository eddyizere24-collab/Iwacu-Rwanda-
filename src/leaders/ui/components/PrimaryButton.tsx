"use client";

import type { ReactNode } from "react";

export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="h-11 min-h-[44px] w-full rounded-xl bg-[#20603D] px-4 text-[15px] font-semibold text-white
                 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20603D]"
    >
      {children}
    </button>
  );
}

export function DestructiveButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 min-h-[44px] w-full rounded-xl border border-red-200 bg-white px-4 text-[15px] font-semibold text-red-600
                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
    >
      {children}
    </button>
  );
}

export function TextButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 min-h-[44px] rounded-xl px-3 text-[15px] font-semibold text-[#20603D]"
    >
      {children}
    </button>
  );
}
