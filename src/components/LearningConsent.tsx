"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { deleteMyContributions, hasLearningConsent, setLearningConsent } from "@/lib/learning/client";

const TEXT: Record<Locale, { agree: string; remove: string; removed: string; failed: string; privacy: string }> = {
  rw: { agree: "Emera ko ibyo mbaza bifasha Iwacu kwiga", remove: "Siba ibyo natanze", removed: "Byasibwe.", failed: "Ntibyakunze. Ongera ugerageze.", privacy: "Ibanga ry'amakuru" },
  en: { agree: "Let my questions help IWACU learn", remove: "Delete what I shared", removed: "Deleted.", failed: "It did not work. Try again.", privacy: "Privacy" },
  fr: { agree: "Mes questions peuvent aider IWACU à apprendre", remove: "Supprimer mes données", removed: "Supprimé.", failed: "Échec. Réessayez.", privacy: "Confidentialité" },
};

/** Shown only when the owner has switched learning on. Unticked until the visitor ticks it. */
export function LearningConsent({ locale }: { locale: Locale }) {
  const [enabled, setEnabled] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setAgreed(hasLearningConsent());
    fetch("/api/learning", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { enabled?: boolean }) => setEnabled(data.enabled === true))
      .catch(() => undefined);
  }, []);

  if (!enabled) return null;
  const text = TEXT[locale];
  return (
    <div className="border-t border-[#d8e6dd] px-3 py-2 text-xs text-[#31543f]">
      <label className="flex min-h-[44px] items-center gap-2 font-semibold">
        <input type="checkbox" className="h-5 w-5" checked={agreed}
          onChange={(event) => { setNote(""); setAgreed(setLearningConsent(event.target.checked)); }} />
        {text.agree}
      </label>
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="min-h-[44px] underline"
          onClick={() => void deleteMyContributions().then((ok) => { setAgreed(false); setNote(ok ? text.removed : text.failed); })}>
          {text.remove}
        </button>
        <Link href="/privacy" className="underline">{text.privacy}</Link>
      </div>
      {note && <p role="status">{note}</p>}
    </div>
  );
}
