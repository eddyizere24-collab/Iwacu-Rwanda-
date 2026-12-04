"use client";

import { useCallback, useEffect, useState } from "react";
import { api, PageTitle, when } from "@/components/office/office-ui";

type Item = { id: number; lang: "rw" | "en" | "fr"; question: string; status: string; created_at: string };

/** Questions visitors agreed to share. Only the national super admin can read or decide. */
export default function LearningPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [status, setStatus] = useState<"pending" | "approved">("pending");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setItems(null);
    const r = await api<{ items: Item[] }>("/api/admin/learning?status=" + status);
    setError(r.ok ? null : r.data.message_kiny || "Habaye ikibazo.");
    setItems(r.ok ? r.data.items ?? [] : []);
  }, [status]);
  useEffect(() => { void load(); }, [load]);

  async function decide(id: number, decision: "approve" | "reject") {
    const r = await api("/api/admin/learning", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, decision }),
    });
    if (!r.ok) { setError(r.data.message_kiny || "Habaye ikibazo."); return; }
    setItems((rows) => (rows ?? []).filter((row) => row.id !== id));
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Ibyo Iwacu yiga" hint="Ibibazo by'ababyemeye. Emeza ibyiza, wange ibindi (birasibwa)." />
      <div className="mb-4 flex gap-2">
        {(["pending", "approved"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
            className={"min-h-[40px] rounded-xl border border-border px-4 text-sm font-bold " + (status === value ? "bg-[#20603D] text-white" : "bg-card")}>
            {value === "pending" ? "Bitegereje" : "Byemejwe"}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {items === null && <p className="text-base text-muted-foreground">Birimo gufunguka...</p>}
      {items && items.length === 0 && !error && <p className="rounded-2xl border border-dashed border-border p-4 text-center text-muted-foreground">Nta kirimo.</p>}
      <ul className="space-y-3">
        {items?.map((item) => (
          <li key={item.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-base font-semibold text-foreground">{item.question}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.lang.toUpperCase()} · {when(item.created_at)}</p>
            <div className="mt-3 flex gap-2">
              {status === "pending" && (
                <button type="button" onClick={() => void decide(item.id, "approve")} className="min-h-[40px] rounded-xl bg-[#20603D] px-4 text-sm font-bold text-white">Emeza</button>
              )}
              <button type="button" onClick={() => void decide(item.id, "reject")} className="min-h-[40px] rounded-xl border border-border px-4 text-sm font-bold">
                {status === "pending" ? "Anga" : "Siba"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
