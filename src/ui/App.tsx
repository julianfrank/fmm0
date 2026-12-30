// src/app/App.tsx
// Composes the app controller, auth gate, and shell.

import { useState } from "react";
import { AuthGate } from "./AuthGate";
import { AppShell } from "./AppShell";
import { useAppController } from "./hooks/useAppController";
import type { Tab } from "./types";

export default function App() {
  const controller = useAppController();
  const [tab, setTab] = useState<Tab>("home");

  if (controller.session.screen !== "ready") {
    return (
      <AuthGate
        screen={controller.session.screen}
        onAuthenticated={controller.session.handleAuthenticated}
      />
    );
  }
  if (!controller.session.data) return null;

  return <AppShell activeTab={tab} onTab={setTab} controller={controller} />;
}
