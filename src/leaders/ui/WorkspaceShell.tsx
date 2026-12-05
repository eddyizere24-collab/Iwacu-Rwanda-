"use client";

import { useEffect, useState } from "react";
import "./leaders.css";
import { TopBar } from "./TopBar";
import { BottomTabs, type TabKey } from "./BottomTabs";
import { HomeScreen } from "./HomeScreen";
import { LeadersScreen } from "./LeadersScreen";
import { MyAreaScreen } from "./MyAreaScreen";
import { MessagesScreen } from "./MessagesScreen";
import { AssistantScreen } from "./AssistantScreen";
import { api } from "./apiClient";
import type { OfficeLevel } from "../scope";
import type { LeaderLevel } from "../repo/types";

export interface OfficeIdentity {
  level: OfficeLevel;
  placeCode: string;
  displayName: string;
}

const OFFICE_LEVEL_TO_LEADER_LEVEL: Partial<Record<OfficeLevel, LeaderLevel>> = {
  akarere: "akarere",
  umurenge: "umurenge",
  akagari: "akagari",
};

export function WorkspaceShell({ office, onSignOut }: { office: OfficeIdentity; onSignOut: () => void }) {
  const [tab, setTab] = useState<TabKey>("home");
  const [addLeaderAt, setAddLeaderAt] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);

  async function pollUnread() {
    const result = await api.get<{ unreadMessages: number }>("/home");
    if (result.ok) setUnread(result.data.unreadMessages);
  }

  useEffect(() => {
    pollUnread();
    const id = setInterval(pollUnread, 15_000);
    return () => clearInterval(id);
  }, []);

  const sessionLeaderLevel = OFFICE_LEVEL_TO_LEADER_LEVEL[office.level] ?? "akarere";

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] flex-col bg-background" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <TopBar officeName={office.displayName} level={office.level} onSignOut={onSignOut} />
      <BottomTabs active={tab} onChange={setTab} unreadMessages={unread} />
      <div className="mx-auto min-h-0 w-full max-w-[1100px] flex-1">
        {tab === "home" && (
          <HomeScreen
            officeName={office.displayName}
            officeLevel={office.level}
            officePlaceCode={office.placeCode}
            onAddLeaderAt={(code) => {
              setAddLeaderAt(code);
              setTab("leaders");
            }}
            onOpenMessages={() => setTab("messages")}
          />
        )}
        {tab === "leaders" && (
          <LeadersScreen
            sessionPlaceCode={office.placeCode}
            sessionPlaceLevel={sessionLeaderLevel}
            addAtPlaceCode={addLeaderAt}
            onConsumedAddAt={() => setAddLeaderAt(null)}
          />
        )}
        {tab === "myArea" && <MyAreaScreen sessionPlaceCode={office.placeCode} />}
        {tab === "messages" && <MessagesScreen sessionOffice={{ level: office.level, placeScopeCode: office.placeCode }} />}
        {tab === "assistant" && <AssistantScreen />}
      </div>
    </div>
  );
}
