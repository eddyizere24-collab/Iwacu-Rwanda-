"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkle } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { SkeletonRows } from "./components/States";

interface AssistantTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  pendingProposalId: string | null;
  createdAt: string;
}

export function AssistantScreen() {
  const { dict } = useLang();
  const [turns, setTurns] = useState<AssistantTurn[] | null>(null);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [resolvedProposals, setResolvedProposals] = useState<Set<string>>(new Set());
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadHistory() {
    const result = await api.get<AssistantTurn[]>("/assistant/history");
    if (result.ok) setTurns(result.data);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [turns?.length, thinking]);

  async function sendMessage(text: string) {
    const message = text.trim();
    if (!message) return;
    setDraft("");
    setTurns((prev) => [
      ...(prev ?? []),
      { id: `local-${Date.now()}`, role: "user", text: message, pendingProposalId: null, createdAt: new Date().toISOString() },
    ]);
    setThinking(true);
    const result = await api.post<AssistantTurn>("/assistant", { message });
    setThinking(false);
    if (result.ok) {
      setTurns((prev) => [...(prev ?? []), result.data]);
    }
  }

  async function resolveProposal(proposalId: string, action: "confirm" | "cancel") {
    setResolvedProposals((prev) => new Set(prev).add(proposalId));
    const result = await api.post<AssistantTurn>("/assistant/confirm", { proposalId, action });
    if (result.ok) {
      setTurns((prev) => [...(prev ?? []), result.data]);
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex-1 overflow-y-auto p-3">
        {turns === null ? (
          <SkeletonRows count={3} />
        ) : (
          <div className="flex flex-col gap-2">
            {turns.map((turn) => (
              <div key={turn.id} className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-[15px] ${
                    turn.role === "user" ? "bg-[#20603D] text-white" : "border border-border bg-card text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{turn.text}</p>
                  {turn.pendingProposalId && !resolvedProposals.has(turn.pendingProposalId) && (
                    <div className="mt-2 flex gap-2 border-t border-border/50 pt-2">
                      <button
                        type="button"
                        onClick={() => resolveProposal(turn.pendingProposalId!, "confirm")}
                        className="h-9 min-h-[36px] flex-1 rounded-lg bg-white px-3 text-[13px] font-semibold text-[#20603D]"
                      >
                        {dict.assistant.confirmButton}
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveProposal(turn.pendingProposalId!, "cancel")}
                        className="h-9 min-h-[36px] flex-1 rounded-lg border border-white/40 px-3 text-[13px] font-semibold text-white/90"
                      >
                        {dict.assistant.cancelButton}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-[13px] text-muted-foreground">
                  <Sparkle size={14} aria-hidden="true" className="animate-pulse" />
                  {dict.assistant.thinking}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto border-t border-border px-2 pt-2">
        {[dict.assistant.chipFindMissing, dict.assistant.chipSearchLeader, dict.assistant.chipSendMessage].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => sendMessage(chip)}
            className="h-9 min-h-[36px] shrink-0 rounded-full border border-border bg-card px-3 text-[13px] text-foreground"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="flex items-end gap-2 p-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={dict.assistant.placeholder}
          rows={1}
          maxLength={2000}
          className="max-h-24 min-w-0 flex-1 resize-none rounded-xl border border-border bg-card px-3 py-2 text-[15px] text-foreground"
          onKeyDown={(e: { key: string; shiftKey: boolean; preventDefault: () => void }) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(draft);
            }
          }}
        />
        <button
          type="button"
          onClick={() => sendMessage(draft)}
          disabled={!draft.trim() || thinking}
          aria-label={dict.messages.send}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#20603D] text-white disabled:opacity-50"
        >
          <Send size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
