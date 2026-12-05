"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Send, Megaphone } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { SkeletonRows, ErrorState, EmptyState } from "./components/States";
import { BottomSheet } from "./components/BottomSheet";
import { PrimaryButton } from "./components/PrimaryButton";
import type { OfficeLevel } from "../scope";

interface OfficeRef {
  level: OfficeLevel;
  placeScopeCode: string;
}
interface ConversationSummary {
  id: string;
  officeA: OfficeRef;
  officeB: OfficeRef;
  lastMessageAt: string | null;
  lastMessageBody: string | null;
  unreadCount: number;
}
interface Message {
  id: string;
  conversationId: string;
  senderOffice: OfficeRef;
  body: string;
  isBroadcast: boolean;
  createdAt: string;
  readAt: string | null;
}

const POLL_MS = 15_000;

function officeKey(o: OfficeRef) {
  return `${o.level}:${o.placeScopeCode}`;
}

export function MessagesScreen({ sessionOffice }: { sessionOffice: OfficeRef }) {
  const { dict } = useLang();
  const [conversations, setConversations] = useState<ConversationSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  async function loadList() {
    const result = await api.get<ConversationSummary[]>("/conversations");
    if (!result.ok) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setConversations(result.data);
    const otherCodes = result.data.map((c) => (officeKey(c.officeA) === officeKey(sessionOffice) ? c.officeB : c.officeA).placeScopeCode);
    const codes = [...new Set(otherCodes)];
    if (codes.length > 0) {
      const namesResult = await api.get<Record<string, { nameRw: string } | null>>(
        `/places/by-code?codes=${codes.map(encodeURIComponent).join(",")}`,
      );
      if (namesResult.ok) {
        const next: Record<string, string> = {};
        for (const [code, place] of Object.entries(namesResult.data)) if (place) next[code] = place.nameRw;
        setNames(next);
      }
    }
  }

  useEffect(() => {
    loadList();
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && !activeId) loadList();
    }, POLL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const activeConv = conversations?.find((c) => c.id === activeId);
  const activeOther = activeConv
    ? officeKey(activeConv.officeA) === officeKey(sessionOffice)
      ? activeConv.officeB
      : activeConv.officeA
    : null;

  return (
    <div className="relative flex h-full bg-background">
      {/* List pane — full width on mobile when nothing is open; a fixed 380px column on desktop, always visible (section 9: "desktop >=1024 uses two panes"). */}
      <div
        className={`${activeId ? "hidden lg:flex" : "flex"} h-full w-full flex-col lg:relative lg:w-[380px] lg:shrink-0 lg:border-r lg:border-border`}
      >
        <div className="flex-1 overflow-y-auto">
          {failed ? (
            <ErrorState text={dict.states.errorGeneric} onRetry={loadList} />
          ) : conversations === null ? (
            <SkeletonRows />
          ) : conversations.length === 0 ? (
            <EmptyState text={dict.messages.emptyConversations} />
          ) : (
            <div className="flex flex-col gap-2 p-3">
              {conversations.map((c) => {
                const other = officeKey(c.officeA) === officeKey(sessionOffice) ? c.officeB : c.officeA;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    aria-current={c.id === activeId}
                    className={`flex min-h-[56px] items-center justify-between rounded-xl border px-4 py-2 text-left ${
                      c.id === activeId ? "border-[#20603D] bg-[#20603D]/5" : "border-border bg-card"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-foreground">
                        {names[other.placeScopeCode] ?? other.placeScopeCode}
                      </span>
                      {c.lastMessageBody && (
                        <span className="block truncate text-[13px] text-muted-foreground">{c.lastMessageBody}</span>
                      )}
                    </span>
                    {c.unreadCount > 0 && (
                      <span className="ml-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#20603D]" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setBroadcastOpen(true)}
          aria-label={dict.messages.broadcast}
          className="fixed bottom-[13rem] right-4 z-30 flex h-14 w-14 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-[#20603D] text-white shadow-sm lg:absolute lg:bottom-4 lg:right-4"
        >
          <Megaphone size={22} aria-hidden="true" />
        </button>
      </div>

      {/* Thread pane — full width on mobile only once a conversation is open; always visible on desktop. */}
      <div className={`${activeId ? "flex" : "hidden lg:flex"} h-full w-full min-w-0 flex-1 flex-col`}>
        {activeId && activeOther ? (
          <ThreadView
            conversationId={activeId}
            otherOffice={activeOther}
            title={names[activeOther.placeScopeCode] ?? activeOther.placeScopeCode}
            onBack={() => {
              setActiveId(null);
              loadList();
            }}
          />
        ) : (
          <EmptyState text={dict.messages.emptyThread} />
        )}
      </div>

      {broadcastOpen && (
        <BroadcastSheet
          onClose={() => setBroadcastOpen(false)}
          onSent={() => {
            setBroadcastOpen(false);
            loadList();
          }}
        />
      )}
    </div>
  );
}

function ThreadView({
  conversationId,
  otherOffice,
  title,
  onBack,
}: {
  conversationId: string;
  otherOffice: OfficeRef;
  title: string;
  onBack: () => void;
}) {
  const { dict } = useLang();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    const result = await api.get<Message[]>(`/conversations/${conversationId}`);
    if (result.ok) setMessages(result.data);
    await api.post("/messages/read", { conversationId });
  }

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages?.length]);

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setSendFailed(false);
    setDraft("");
    const result = await api.post("/messages", {
      targetLevel: otherOffice.level,
      targetPlaceCode: otherOffice.placeScopeCode,
      body,
    });
    setSending(false);
    if (!result.ok) {
      setSendFailed(true);
      setDraft(body);
      return;
    }
    load();
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex h-[52px] items-center gap-2 border-b border-border px-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={dict.common.close}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl lg:hidden"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <span className="min-w-0 flex-1 truncate text-[16px] font-semibold text-foreground">{title}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {messages === null ? (
          <SkeletonRows count={3} />
        ) : messages.length === 0 ? (
          <EmptyState text={dict.messages.emptyThread} />
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="flex items-end gap-2 border-t border-border p-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={dict.messages.composerPlaceholder}
          rows={1}
          maxLength={2000}
          className="max-h-24 min-w-0 flex-1 resize-none rounded-xl border border-border bg-card px-3 py-2 text-[15px] text-foreground"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || !draft.trim()}
          aria-label={dict.messages.send}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#20603D] text-white disabled:opacity-50"
        >
          <Send size={18} aria-hidden="true" />
        </button>
      </div>
      {sendFailed && <p className="px-3 pb-2 text-[13px] text-red-600">{dict.messages.sendFailed}</p>}
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const { dict } = useLang();
  return (
    <div className={`max-w-[80%] rounded-xl px-3 py-2 ${message.isBroadcast ? "self-start bg-amber-50" : "self-start bg-card border border-border"}`}>
      {message.isBroadcast && (
        <p className="mb-1 text-[11px] font-semibold text-amber-700">{dict.messages.broadcastSenderLabel}</p>
      )}
      <p className="whitespace-pre-wrap text-[15px] text-foreground">{message.body}</p>
      {message.readAt && <p className="mt-1 text-[11px] text-muted-foreground">{dict.messages.readLabel}</p>}
    </div>
  );
}

function BroadcastSheet({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const { dict } = useLang();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (typeof window !== "undefined" && !window.confirm(dict.messages.broadcastConfirm)) return;
    setSending(true);
    setError(null);
    const result = await api.post("/messages/broadcast", { body: body.trim() });
    setSending(false);
    if (!result.ok) {
      setError(result.error.message_rw);
      return;
    }
    onSent();
  }

  return (
    <BottomSheet title={dict.messages.broadcast} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <textarea
          autoFocus
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder={dict.messages.composerPlaceholder}
          className="w-full resize-none rounded-xl border border-border bg-card p-3 text-[15px] text-foreground"
        />
        {error && <p className="text-[13px] text-red-600">{error}</p>}
        <PrimaryButton onClick={send} disabled={sending || !body.trim()}>
          {dict.messages.send}
        </PrimaryButton>
      </div>
    </BottomSheet>
  );
}
