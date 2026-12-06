"use client";

import { useState } from "react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton } from "./components/PrimaryButton";
import { t } from "../i18n/index";

interface BulkResult {
  created: number;
  skipped: number;
  failed: { line: number; reasonRw: string; reasonEn: string }[];
}

export function BulkImportSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { dict, lang } = useLang();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const response = await api.post<BulkResult>("/leaders/import", { text });
    setBusy(false);
    if (!response.ok) {
      setError(lang === "en" ? response.error.message_en : response.error.message_rw);
      return;
    }
    setResult(response.data);
    if (response.data.created > 0) onDone();
  }

  return (
    <BottomSheet title={dict.leaders.importTitle} onClose={onClose}>
      <p className="mb-3 whitespace-pre-line text-[13px] text-muted-foreground">{dict.leaders.importHelp}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        spellCheck={false}
        aria-label={dict.leaders.importTitle}
        className="mb-3 w-full rounded-xl border border-border bg-card p-3 text-[14px] text-foreground outline-none"
      />
      {error && <p className="mb-3 text-[13px] text-red-600">{error}</p>}
      {result && (
        <div className="mb-3 text-[13px] text-foreground">
          <p className="font-semibold">
            {t(dict.leaders.importSummary, { created: result.created, skipped: result.skipped, failed: result.failed.length })}
          </p>
          <ul className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto text-muted-foreground">
            {result.failed.slice(0, 50).map((f) => (
              <li key={f.line}>{t(dict.leaders.importFailedLine, { line: f.line, reason: lang === "en" ? f.reasonEn : f.reasonRw })}</li>
            ))}
          </ul>
        </div>
      )}
      <PrimaryButton onClick={run} disabled={busy || text.trim().length === 0}>
        {dict.leaders.importRun}
      </PrimaryButton>
    </BottomSheet>
  );
}
