// src/ui/AuthGate.tsx
import { SetupScreen, UnlockScreen } from "./components/AuthScreens";
import type { AppController, Screen } from "../core/controller";

/** Loading, first-run setup, and unlock screens shown before the vault is ready. */
export function AuthGate({
  screen,
  session,
}: {
  screen: Exclude<Screen, "ready">;
  session: AppController["session"];
}) {
  if (screen === "loading") {
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <p className="auth-lede">Loading your vault…</p>
        </div>
      </main>
    );
  }
  if (screen === "setup") return <SetupScreen session={session} />;
  return <UnlockScreen session={session} />;
}
