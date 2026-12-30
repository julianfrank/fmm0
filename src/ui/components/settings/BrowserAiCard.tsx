// src/components/settings/BrowserAiCard.tsx
// "Chrome AI (Prompt API)" card: check availability, download the built-in
// Gemini Nano model, run a smoke test, and pick the primary provider when
// both OpenRouter and Chrome AI are usable. An info area reveals exactly
// what was sent and received for the last check/test (debug info).
import { useState } from "react";
import { Icon } from "../Icon";
import type { FinancialData } from "../../../core/types";
import { PROVIDER_LABELS, type AiProvider } from "../../../core/ai/types";
import {
  checkBrowserAIAvailability,
  downloadBrowserAIModel,
  testBrowserAIConfig,
} from "../../../core/ai/browserai";
import type { StatusMessage } from "./types";
import { keyTestError } from "./keyTestError";

type Availability = "readily" | "downloadable" | "downloading" | "unavailable";

export function BrowserAiCard({
  data,
  primaryProvider,
  onSetPrimaryProvider,
}: {
  data: FinancialData;
  primaryProvider?: "openrouter" | "browser-ai" | null;
  onSetPrimaryProvider: (provider: "openrouter" | "browser-ai" | null) => void;
}) {
  const [status, setStatus] = useState<Availability | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<StatusMessage | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [primarySelect, setPrimarySelect] = useState<AiProvider | "">(primaryProvider ?? "");

  const hasOpenRouter = !!data.orKey?.trim();
  const chromeAIReady = status === "readily";

  const getBrowserVersion = () => {
    const ua = window?.navigator?.userAgent ?? "";
    const m = ua.match(/Chrome\s+(\d+\.\d+)/);
    return m ? `${m[1].split(".")[0]}.${m[1].split(".")[1]}` : "Unknown";
  };

  const handleCheck = async () => {
    setBusy(true);
    setMsg({ kind: "info", text: "Checking Chrome AI availability…" });
    try {
      const availability = await checkBrowserAIAvailability();
      const browserVersion = getBrowserVersion();
      setStatus(availability);
      if (availability === "unavailable") {
        setMsg({
          kind: "err",
          text: `Chrome AI is unavailable here. Your browser is Chrome ${browserVersion}. Please install Chrome 148+ on desktop.`,
        });
      } else if (availability === "readily") {
        setMsg({ kind: "ok", text: "Chrome AI model is ready on this device." });
      } else if (availability === "downloadable") {
        setMsg({
          kind: "info",
          text: "Model not downloaded yet. Use “Download model” — it is ready when available.",
        });
      } else if (availability === "downloading") {
        setMsg({
          kind: "info",
          text: "Chrome is already downloading the model. Check back soon.",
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
    setMsg({ kind: "info", text: "Downloading Chrome AI model… This can take a while." });
    try {
      await downloadBrowserAIModel((loaded) => setProgress(Math.round(loaded * 100)));
      const availability = await checkBrowserAIAvailability();
      setStatus(availability);
      if (availability === "readily") {
        setMsg({ kind: "ok", text: "Model downloaded. Chrome AI is ready." });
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
    setMsg({ kind: "info", text: "Testing Chrome AI…" });
    try {
      const response = await testBrowserAIConfig();
      setMsg({ kind: "ok", text: "Chrome AI works. You can make it primary below." });
      // Debug info: reveal exactly what was sent and what came back.
      setInfo(
        `Last test — sent: "Reply with the single word: ready" | received: "${response.slice(0, 120)}"`,
      );
    } catch (e) {
      const text = e instanceof Error ? e.message : "Chrome AI test failed.";
      setMsg({ kind: "err", text: keyTestError(text) });
    } finally {
      setTesting(false);
    }
  };

  const handlePrimaryChange = (value: string) => {
    const provider =
      value === "browser-ai" ? "browser-ai" : value === "openrouter" ? "openrouter" : null;
    setPrimarySelect((provider as AiProvider) ?? "");
    onSetPrimaryProvider(provider);
    if (provider) {
      setInfo(`Active provider: ${PROVIDER_LABELS[provider]}`);
    }
  };

  return (
    <section className="card">
      <h3>{PROVIDER_LABELS["browser-ai"]}</h3>
      <p className="hint">
        Chrome’s built-in Gemini Nano model runs locally — no API key, works offline once
        downloaded. Requires Chrome 148+ on desktop (e.g. Chrome 148.0).
      </p>

      {status === null && (
        <p className="hint">
          <Icon name="sparkle" size={14} /> Check availability to see if this device supports it.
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
          {busy ? "Working…" : "Check availability"}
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
            {testing ? "Testing…" : "Test Chrome AI"}
          </button>
        )}
      </div>

      {chromeAIReady && (
        <div className="field">
          <label htmlFor="primary-provider">Primary provider</label>
          <select
            id="primary-provider"
            value={primarySelect}
            onChange={(e) => handlePrimaryChange(e.target.value)}
          >
            <option value="" disabled>
              Select primary provider
            </option>
            {hasOpenRouter ? (
              <>
                <option value="openrouter">OpenRouter (primary)</option>
                <option value="browser-ai">Chrome AI (primary)</option>
              </>
            ) : (
              <option value="browser-ai">Chrome AI (primary)</option>
            )}
          </select>
        </div>
      )}

      {msg && (
        <p className={`form-msg ${msg.kind === "ok" ? "ok" : msg.kind === "err" ? "err" : ""}`}>
          {msg.text}
        </p>
      )}
      {info && <p className="form-msg info">{info}</p>}
    </section>
  );
}
