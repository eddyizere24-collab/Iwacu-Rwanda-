"use client";

import { Home, Users, MapPin, MessageCircle, Sparkles } from "lucide-react";
import { useLang } from "./LangContext";

export type TabKey = "home" | "leaders" | "myArea" | "messages" | "assistant";

const TABS: { key: TabKey; Icon: typeof Home }[] = [
  { key: "home", Icon: Home },
  { key: "leaders", Icon: Users },
  { key: "myArea", Icon: MapPin },
  { key: "messages", Icon: MessageCircle },
  { key: "assistant", Icon: Sparkles },
];

export function BottomTabs({
  active,
  onChange,
  unreadMessages = 0,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  unreadMessages?: number;
}) {
  const { dict } = useLang();
  return (
    <nav
      className="sticky bottom-[8.5rem] z-20 flex h-14 items-stretch border-y border-border bg-card"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label={dict.tabs.home}
    >
      <div className="mx-auto flex w-full max-w-[1100px] items-stretch lg:justify-center lg:gap-10">
        {TABS.map(({ key, Icon }) => {
          const isActive = key === active;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              aria-current={isActive ? "page" : undefined}
              className="relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 lg:flex-none lg:px-4"
            >
              <Icon size={22} color={isActive ? "#20603D" : "currentColor"} aria-hidden="true" />
              <span className={`text-[11px] ${isActive ? "font-semibold text-[#20603D]" : "text-muted-foreground"}`}>
                {dict.tabs[key]}
              </span>
              {key === "messages" && unreadMessages > 0 && (
                <span className="absolute right-[22%] top-1 h-2 w-2 rounded-full bg-[#20603D]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
