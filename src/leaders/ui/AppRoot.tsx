"use client";

import { useEffect, useState } from "react";
import { LangProvider } from "./LangContext";
import { ToastProvider } from "./ToastContext";
import { EntryScreen } from "./EntryScreen";
import { WorkspaceShell, type OfficeIdentity } from "./WorkspaceShell";
import { api } from "./apiClient";

export function AppRoot() {
  return (
    <LangProvider>
      <ToastProvider>
        <AppBody />
      </ToastProvider>
    </LangProvider>
  );
}

function AppBody() {
  const [office, setOffice] = useState<OfficeIdentity | null | "loading">("loading");

  async function checkSession() {
    const result = await api.get<OfficeIdentity>("/me");
    setOffice(result.ok ? result.data : null);
  }

  useEffect(() => {
    checkSession();
  }, []);

  async function signOut() {
    await api.del("/session");
    setOffice(null);
  }

  if (office === "loading") {
    return <div className="h-dvh bg-background" aria-hidden="true" />;
  }
  if (office === null) {
    return <EntryScreen onSignedIn={checkSession} />;
  }
  return <WorkspaceShell office={office} onSignOut={signOut} />;
}
