// src/components/settings/AiProvidersCard.tsx
// \"AI Providers\" card: Nvidia.build key/model entry, testing, saving,
// primary-provider selection (shown only when multiple providers are configured),
// and a status badge showing the active provider.
import { useState } from "react";
import { Icon } from "../Icon";
import type { FinancialData } from "../../types";
import { PROVIDER_LABELS, type AiProvider, type ProviderConfig } from "../../utils/ai/types";
import { testProviderConfig } from "../../utils/ai/chat";

import type { StatusMessage } from "./types";
import { keyTestError } from "./keyTestError";

export function AIProvidersCard({
  data,
  nvidiaKey,
  nvidiaModel,
  primaryProvider,
  onSetNvidiaKey,
  onSetNvidiaModel,
  onSetPrimaryProvider,
}: {
  data: FinancialData;
  nvidiaKey?: string | null;
  nvidiaModel?: string | null;
  primaryProvider?: "openrouter" | "nvidia" | null;
  onSetNvidiaKey: (key: string | null) => void;
  onSetNvidiaModel: (model: string | null) => void;
  onSetPrimaryProvider: (provider: "openrouter" | "nvidia" | null) => void;
}) {
  const [nvidiaKeyInput, setNvidiaKeyInput] = useState(nvidiaKey ?? "");
  const [nvidiaModelInput, setNvidiaModelInput] = useState(nvidiaModel ?? "");
  const [testing, setTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [msg, setMsg] = useState<StatusMessage | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [primarySelect, setPrimarySelect] = useState<AiProvider | "">(primaryProvider ?? ""); // "openrouter", "nvidia", or ""

  const hasOpenRouter = !!data.orKey?.trim();
  const hasNvidia = !!nvidiaKey?.trim();
  const bothConfigured = hasOpenRouter && hasNvidia;

  const handleSaveNvidia = () => {
    if (!nvidiaKeyInput.trim() || !nvidiaModelInput.trim()) {
      setMsg({ kind: "err", text: "Enter the Nvidia API key first." });
      return;
    }
    onSetNvidiaKey(nvidiaKeyInput);
    onSetNvidiaModel(nvidiaModelInput);
    setNvidiaKeyInput("");
    setNvidiaModelInput("");
    setMsg({ kind: "ok", text: "Nvidia key saved." });
    setInfo(null);
  };

  const handleTestNvidia = async () => {
    const key = nvidiaKeyInput.trim() || nvidiaKey?.trim() || "";
    const model = nvidiaModelInput.trim() || nvidiaModel?.trim() || "";
    if (!key) {
      setMsg({ kind: "err", text: "Enter a Nvidia key first." });
      return;
    }
    const config: ProviderConfig = { provider: "nvidia", apiKey: key, model };
    setTesting(true);
    setMsg({ kind: "info", text: "Testing Nvidia key…" });
    try {
      await testProviderConfig(config);
      setMsg({ kind: "ok", text: "Nvidia key works. Save it." });
    } catch (e) {
      const text = e instanceof Error ? keyTestError(e.message) : "Nvidia key test failed.";
      setMsg({ kind: "err", text });
    } finally {
      setTesting(false);
    }
  };

  const handleClearNvidia = () => {
    onSetNvidiaKey(null);
    onSetNvidiaModel(null);
    setNvidiaKeyInput("");
    setNvidiaModelInput("");
    setMsg(null);
    setInfo(null);
  };

  const handlePrimaryChange = (value: string) => {
    const provider = value === "nvidia" ? "nvidia" : value === "openrouter" ? "openrouter" : null;
    setPrimarySelect(provider ?? "");
    onSetPrimaryProvider(provider);
    if (provider) {
      setInfo(`Active provider: ${PROVIDER_LABELS[provider]}`);
    }
  };

  return (
    <section className="card">
      <h3>{primarySelect ? PROVIDER_LABELS[primarySelect] : "—"}</h3>
      <p className="hint">
        Configure Nvidia Build API key and model. When an OpenRouter key is also present, you can
        pick which one is primary via the dropdown below.
      </p>

      <div className="field">
        <label htmlFor="nvidia-key">Nvidia API Key</label>
        <div className="input-row">
          <input
            id="nvidia-key"
            type={showKey ? "text" : "password"}
            value={nvidiaKeyInput}
            onChange={(e) => setNvidiaKeyInput(e.target.value)}
            placeholder={nvidiaKey ? "Enter a new key to replace" : "nvapi-…"}
            autoComplete="off"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle key visibility"
            onClick={() => setShowKey((v) => !v)}
          >
            <Icon name={showKey ? "eye-off" : "eye"} size={18} />
          </button>
        </div>
      </div>

      <div className="field">
        <label htmlFor="nvidia-model">Nvidia model</label>
        <input
          id="nvidia-model"
          type="text"
          value={nvidiaModelInput}
          onChange={(e) => setNvidiaModelInput(e.target.value)}
          placeholder="nvidia/llama-3.1-70b"
          autoComplete="off"
        />
      </div>

      {bothConfigured && (
        <div className="field">
          <label htmlFor="primary-provider">Primary provider</label>
          <select
            id="primary-provider"
            value={primarySelect}
            onChange={(e) => handlePrimaryChange(e.target.value as any)}
          >
            <option value="" disabled>
              Select primary provider
            </option>
            <option value="openrouter">OpenRouter (primary)</option>
            <option value="nvidia">Nvidia (primary)</option>
          </select>
        </div>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSaveNvidia}
          disabled={!nvidiaKeyInput.trim()}
        >
          Save Nvidia key
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleTestNvidia}
          disabled={testing || !nvidiaKeyInput.trim()}
        >
          Test Nvidia key
        </button>
        {hasNvidia && (
          <button type="button" className="btn btn-ghost" onClick={handleClearNvidia}>
            Remove Nvidia key
          </button>
        )}
      </div>

      {msg && <p className={`form-msg ${msg.kind === "ok" ? "ok" : "err"}`}>{msg.text}</p>}
      {info && <p className="form-msg info">{info}</p>}
    </section>
  );
}
