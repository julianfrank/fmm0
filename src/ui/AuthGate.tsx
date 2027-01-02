// src/ui/AuthGate.tsx
import { useEffect, useState } from "react";
import { SetupScreen, UnlockScreen } from "./components/AuthScreens";
import { Icon } from "./components/Icon";
import type { AppController, BrowserAiAvailability, Screen } from "../core/controller";

type GateStatus = "checking" | BrowserAiAvailability | "error";

/** Loading, Prompt API gate, first-run setup, and unlock screens shown before the vault is ready. */
export function AuthGate({
  screen,
  session,
  browserAi,
}: {
  screen: Exclude<Screen, "ready">;
  session: AppController["session"];
  browserAi: AppController["browserAi"];
}) {
  const [status, setStatus] = useState<GateStatus>("checking");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [detail, setDetail] = useState("");

  const check = async () => {
    setDetail("");
    setStatus("checking");
    try {
      const result = await browserAi.check();
      setStatus(result);
      // The pre-login gate is the first real readiness confirmation; keep it as verified
      // so Settings/provider priority reflects it after unlock.
      if (result === "readily") browserAi.markVerified();
    } catch (err) {
      setStatus("error");
      setDetail(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    void check();
  }, []);

  const handleDownload = async () => {
    setDetail("");
    setDownloadProgress(0);
    setStatus("downloading");
    try {
      await browserAi.download((loaded) => {
        setDownloadProgress(loaded);
      });
      setDownloadProgress(1);
      setStatus("readily");
      browserAi.markVerified();
    } catch (err) {
      setDownloadProgress(null);
      setStatus("downloadable");
      setDetail(err instanceof Error ? err.message : "Could not download the on-device model.");
    }
  };

  if (screen === "loading") {
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <p className="auth-lede">Loading your vault.</p>
        </div>
      </main>
    );
  }

  if (status !== "readily") {
    return (
      <PromptApiGate
        status={status}
        detail={detail}
        downloadProgress={downloadProgress}
        onCheck={() => void check()}
        onDownload={() => void handleDownload()}
      />
    );
  }

  if (screen === "setup") return <SetupScreen session={session} promptApiReady />;
  return <UnlockScreen session={session} promptApiReady />;
}

function PromptApiGate({
  status,
  detail,
  downloadProgress,
  onCheck,
  onDownload,
}: {
  status: GateStatus;
  detail: string;
  downloadProgress: number | null;
  onCheck: () => void;
  onDownload: () => void;
}) {
  const checking = status === "checking";
  const downloading = status === "downloading";
  const unavailable = status === "unavailable";
  const errored = status === "error";
  const needsDownload = status === "downloadable";

  const title =
    unavailable || errored
      ? "This browser can't run FMM yet"
      : needsDownload || downloading
        ? "One more step before you start"
        : "Checking your browser...";

  const message = unavailable
    ? "Family Money Manager needs a browser with built-in AI (the Prompt API) to work. For the best experience, use the latest Chrome or Edge on desktop and make sure the Prompt API is turned on."
    : errored
      ? "We couldn't confirm Prompt API support on this browser. Try again, or use the latest Chrome or Edge on desktop with built-in AI enabled."
      : needsDownload
        ? "Your browser supports built-in AI, but the on-device model isn't ready yet. Download it to continue. This keeps your AI help private on your device."
        : downloading
          ? "Downloading the on-device AI model. This can take a moment the first time."
          : "Checking whether this browser supports the built-in Prompt API...";

  const statusLabel = unavailable
    ? "Status: Prompt API not supported in this browser."
    : errored
      ? "Status: Could not check Prompt API."
      : needsDownload
        ? "Status: Prompt API supported, but model not ready."
        : downloading
          ? "Status: Model downloading..."
          : "Status: Checking...";

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <div className="auth-mark">
          <Icon name="sparkle" size={22} />
        </div>
        <h1>{title}</h1>
        <p className="auth-lede">{message}</p>

        <div className="prompt-gate-status" role="status" aria-live="polite">
          <p className="prompt-gate-status-label">{statusLabel}</p>
          {downloading && downloadProgress !== null && (
            <div className="prompt-gate-progress" aria-label="Model download progress">
              <div
                className="prompt-gate-progress-bar"
                style={{ width: `${Math.max(4, Math.round(downloadProgress * 100))}%` }}
              />
            </div>
          )}
          {downloading && downloadProgress !== null && (
            <p className="hint">{Math.round(downloadProgress * 100)}% downloaded</p>
          )}
          {detail && (
            <p className="form-error" role="alert">
              {detail}
            </p>
          )}
        </div>

        <div className="btn-row" style={{ marginTop: "1rem" }}>
          {needsDownload && (
            <button type="button" className="btn btn-primary" onClick={onDownload}>
              Download model
            </button>
          )}
          <button
            type="button"
            className={needsDownload ? "btn btn-secondary" : "btn btn-primary"}
            onClick={onCheck}
            disabled={checking || downloading}
          >
            {checking ? "Checking..." : "Check again"}
          </button>
        </div>

        <details className="prompt-gate-why">
          <summary>Why this is needed</summary>
          <p className="hint" style={{ marginTop: "0.5rem" }}>
            FMM uses on-device AI for private, hands-free money help. Your data stays on this
            device. If your browser doesn't support the Prompt API yet, try Chrome or Edge on
            desktop and enable the built-in AI feature.
          </p>
        </details>
      </div>
    </main>
  );
}
