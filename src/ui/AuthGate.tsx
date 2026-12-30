import { SetupScreen, UnlockScreen } from "./components/AuthScreens";
import type { FinancialData } from "../core/types";
import type { Screen } from "./types";

/** Loading, first-run setup, and unlock screens shown before the vault is ready. */
export function AuthGate({
  screen,
  onAuthenticated,
}: {
  screen: Exclude<Screen, "ready">;
  onAuthenticated: (d: FinancialData) => void;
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
  if (screen === "setup") return <SetupScreen onDone={onAuthenticated} />;
  return <UnlockScreen onUnlocked={onAuthenticated} />;
}
