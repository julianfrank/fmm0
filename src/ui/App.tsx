// src/ui/App.tsx
// Composition root: subscribes to the controller and renders gate or shell.

import { useState } from "react";
import { AuthGate } from "./AuthGate";
import { AppShell } from "./AppShell";
import { useController } from "./useController";
import { useTheme } from "./useTheme";
import type { Tab } from "./types";

export default function App() {
  const controller = useController();
  // Keep theme mode active (system/auto listeners) across auth + app screens.
  useTheme();
  const [tab, setTab] = useState<Tab>("home");
  const { screen } = controller.getSnapshot();

  if (screen !== "ready") {
    return (
      <AuthGate
        screen={screen as Exclude<typeof screen, "ready">}
        session={controller.session}
        browserAi={controller.browserAi}
      />
    );
  }
  if (!controller.getSnapshot().data) return null;

  return <AppShell activeTab={tab} onTab={setTab} controller={controller} />;
}
