// src/components/settings/BrowserAiCard.tsx
// Chrome AI (Prompt API) sub-card: check availability, download the built-in
// model, and run a smoke test. Verification is recorded by the controller on success.
import { useState } from "react";
import { Icon } from "../Icon";
import type { AppController } from "../../../core/controller";
import { PROVIDER_EMOJI, PROVIDER_SHORT_LABELS } from "../../../core/controller";
import type { StatusMessage } from "./types";
import { keyTestError } from "./keyTestError";

type Availability = "readily" | "downloadable" | "downloading" | "unavailable";

export function BrowserAiCard({
  browserAi,
  verified = false,
}: {
  browserAi: AppController["browserAi"];
  verified?: boolean;
}) {
  const [status, setStatus] = useState<Availability | null>(verified ? "readily" : null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<StatusMessage | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const getBrowserVersion = () => {
    const ua = window?.navigator?.userAgent ?? "";
    const m = ua.match(/Chrome\s+(\d+\.\d+)/);
    return m ? `${m[1].split(".")[0]}.${m[1].split(".")[1]}` : "Unknown";
  };

  const handleCheck = async () => {
    setBusy(true);
    setMsg({ kind: "info", text: "Checking Chrome AI availability..." });
    try {
      const availability = await browserAi.check();
      const browserVersion = getBrowserVersion();
      setStatus(availability);
      if (availability === "unavailable") {
        setMsg({
          kind: "err",
          text: `Chrome AI is unavailable here. Your browser is Chrome ${browserVersion}. Install Chrome 148+ on desktop to use on-device AI.`,
        });
      } else if (availability === "readily") {
        setMsg({ kind: "ok", text: "Chrome AI model is ready on this device. Test it to verify." });
      } else if (availability === "downloadable") {
        setMsg({
          kind: "info",
          text: "Model not downloaded yet. Download it, then test it to enable AI.",
        });
      } else if (availability === "downloading") {
        setMsg({
          kind: "info",
          text: "Chrome is already downloading the model. Check back soon, then test it.",
        });
      }
    } catch (e) {
      const text = e instanceof Error ? e.message : "Availability check failed.";
      setMsg({ kind: "err", text: keyTestError(text) });
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    setBusy(true);
    setProgress(0);
    setMsg({ kind: "info", text: "Downloading Chrome AI model... This can take a while." });
    try {
      await browserAi.download((loaded) => setProgress(Math.round(loaded * 100)));
      const availability = await browserAi.check();
      setStatus(availability);
      if (availability === "readily") {
        setMsg({ kind: "ok", text: "Model downloaded. Test Chrome AI to verify it." });
      } else {
        setMsg({ kind: "info", text: `Download in progress (${availability}).` });
      }
    } catch (e) {
      const text = e instanceof Error ? e.message : "Download failed.";
      setMsg({ kind: "err", text: keyTestError(text) });
    } finally {
      setProgress(null);
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setMsg({ kind: "info", text: "Testing Chrome AI..." });
    try {
      const response = await browserAi.test();
      setMsg({ kind: "ok", text: "Chrome AI works and is verified for AI features." });
      setInfo(
        `Last test - sent: "Reply with the single word: ready" | received: "${response.slice(0, 120)}"`,
      );
    } catch (e) {
      const text = e instanceof Error ? e.message : "Chrome AI test failed.";
      setMsg({ kind: "err", text: keyTestError(text) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="ai-subcard">
      <div className="ai-subcard-head">
        <h4>
          {PROVIDER_EMOJI["browser-ai"]} {PROVIDER_SHORT_LABELS["browser-ai"]} (on-device)
        </h4>
        {verified ? (
          <span className="ai-status-pill ok">Verified</span>
        ) : status === "readily" ? (
          <span className="ai-status-pill ok">Ready</span>
        ) : (
          <span className="ai-status-pill">Setup needed</span>
        )}
      </div>
      <p className="hint">
        Use Chrome's built-in on-device model (Gemini Nano) — no API key and works offline once
        downloaded. Check availability, download the model if needed, then test it to enable AI.
        Requires Chrome 148+ on desktop.
      </p>

      {status === null && !verified && (
        <p className="hint">
          <Icon name="sparkle" size={14} /> Check availability to see if this device supports it.
        </p>
      )}
      {verified && status === "readily" && !msg && (
        <p className="form-msg ok">
          <Icon name="check" size={14} /> Chrome AI was tested and is verified for AI features.
        </p>
      )}

      {status !== null && (
        <p
          className={`form-msg ${status === "readily" ? "ok" : status === "unavailable" ? "err" : ""}`}
        >
          <strong>Status:</strong> {status}
        </p>
      )}

      {progress !== null && (
        <div
          className="import-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label="Model download progress"
        >
          <div className="import-bar-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className="btn-row">
        <button type="button" className="btn btn-primary" onClick={handleCheck} disabled={busy}>
          {busy ? "Working..." : "Check availability"}
        </button>
        {(status === "downloadable" || status === "downloading") && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDownload}
            disabled={busy}
          >
            {progress !== null ? `Downloading ${progress}%` : "Download model"}
          </button>
        )}
        {status === "readily" && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleTest}
            disabled={testing}
          >
            {testing ? "Testing..." : "Test Chrome AI"}
          </button>
        )}
      </div>

      {msg && (
        <p className={`form-msg ${msg.kind === "ok" ? "ok" : msg.kind === "err" ? "err" : ""}`}>
          {msg.text}
        </p>
      )}
      {info && <p className="form-msg info">{info}</p>}
    </div>
  );
}
