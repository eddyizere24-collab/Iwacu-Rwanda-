"use client";

import { useEffect, useState } from "react";
import { ChevronRight, MessageCircle } from "lucide-react";
import { useLang } from "./LangContext";
import { api } from "./apiClient";
import { SkeletonRows, ErrorState, EmptyState } from "./components/States";
import { t } from "../i18n/index";

interface HomeTodo {
  placesWithoutLeader: string[];
  unreadMessages: number;
}

export function HomeScreen({
  officeName,
  onAddLeaderAt,
  onOpenMessages,
}: {
  officeName: string;
  onAddLeaderAt: (placeCode: string) => void;
  onOpenMessages: () => void;
}) {
  const { dict, lang } = useLang();
  const [todo, setTodo] = useState<HomeTodo | null>(null);
  const [failed, setFailed] = useState(false);
  const [names, setNames] = useState<Record<string, { nameRw: string; nameEn?: string } | null>>({});

  async function load() {
    setFailed(false);
    setTodo(null);
    const result = await api.get<HomeTodo>("/home");
    if (result.ok) {
      setTodo(result.data);
      // Each row must say WHICH place has no leader yet, so resolve the codes to names.
      const codes = result.data.placesWithoutLeader.slice(0, 100);
      if (codes.length > 0) {
        const looked = await api.get<Record<string, { nameRw: string; nameEn?: string } | null>>(
          `/places/by-code?codes=${codes.map(encodeURIComponent).join(",")}`,
        );
        if (looked.ok) setNames(looked.data);
      }
    } else setFailed(true);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background px-4 pb-6 pt-4">
      <p className="mb-4 text-[17px] font-semibold text-foreground">{t(dict.home.greeting, { officeName })}</p>

      {failed ? (
        <ErrorState text={dict.states.errorGeneric} onRetry={load} />
      ) : todo === null ? (
        <SkeletonRows count={3} />
      ) : (
        <div className="flex flex-col gap-4">
          {todo.unreadMessages > 0 && (
            <button
              type="button"
              onClick={onOpenMessages}
              className="flex h-14 min-h-[44px] items-center justify-between rounded-xl border border-border bg-card px-4"
            >
              <span className="flex items-center gap-3">
                <MessageCircle size={20} aria-hidden="true" className="text-[#20603D]" />
                <span className="text-[15px] text-foreground">{dict.home.unreadMessages}</span>
              </span>
              <span className="rounded-full bg-[#20603D] px-2 py-0.5 text-[11px] font-semibold text-white">
                {todo.unreadMessages}
              </span>
            </button>
          )}

          {todo.placesWithoutLeader.length === 0 && todo.unreadMessages === 0 ? (
            <EmptyState text={dict.home.allDone} />
          ) : (
            todo.placesWithoutLeader.length > 0 && (
              <div>
                <p className="mb-2 text-[13px] font-semibold text-muted-foreground">{dict.home.todoTitle}</p>
                <div className="flex flex-col gap-2">
                  {todo.placesWithoutLeader.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onAddLeaderAt(code)}
                      className="flex h-14 min-h-[44px] items-center justify-between rounded-xl border border-border bg-card px-4 text-left"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[15px] font-semibold text-foreground">
                          {(lang === "en" ? names[code]?.nameEn : undefined) ?? names[code]?.nameRw ?? code}
                        </span>
                        <span className="text-[12px] text-muted-foreground">{dict.home.noLeaderRecorded}</span>
                      </span>
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-[#20603D]">
                        {dict.home.tapToAdd}
                        <ChevronRight size={16} aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
