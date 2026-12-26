// src/components/SettingsTab.tsx
import { useState } from "react";
import type { Profile } from "../types";
import { askAI, DEFAULT_AI_MODEL, fetchAIModels } from "../utils/coach";
import { Icon } from "./Icon";

export function SettingsTab({
  profile,
  orKey,
  orModel,
  onRename,
  onSetOrKey,
  onSetOrModel,
  onChangePassword,
  onLock,
  onEraseAll,
}: {
  profile: Profile;
  orKey: string | null;
  orModel: string | null;
  onRename: (name: string) => void;
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>;
  onLock: () => void;
  onEraseAll: () => void;
}) {
  const [name, setName] = useState(profile.name);
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [keyMsg, setKeyMsg] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [eraseArmed, setEraseArmed] = useState(false);
  const [keyTested, setKeyTested] = useState(false);
  const [testing, setTesting] = useState(false);
  const [modelChoice, setModelChoice] = useState(orModel ?? DEFAULT_AI_MODEL);
  const [modelList, setModelList] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [testMsg, setTestMsg] = useState<{ kind: "ok" | "err" | "info"; text: string } | null>(
    null,
  );

  const handleNameSave = () => {
    if (!name.trim()) {
      setNameMsg("Name cannot be empty.");
      return;
    }
    onRename(name.trim());
    setNameMsg("Name updated.");
  };

  const handleKeySave = () => {
    const trimmed = key.trim();
    if (trimmed) {
      onSetOrKey(trimmed);
      onSetOrModel(modelChoice.trim() || null);
      setKey("");
      setKeyTested(false);
      setTestMsg(null);
      setKeyMsg("OpenRouter key saved.");
    } else {
      setKeyMsg(null);
    }
  };

  const handleKeyClear = () => {
    onSetOrKey(null);
    onSetOrModel(null);
    setKey("");
    setKeyMsg("OpenRouter key removed.");
    setKeyTested(false);
    setTestMsg(null);
    setModelChoice(DEFAULT_AI_MODEL);
    setModelList([]);
  };

  const keyTestError = (msg: string): string => {
    const low = msg.toLowerCase();
    if (msg.includes("(401)")) return "Key rejected (401). Double-check the key and try again.";
    if (msg.includes("(402)")) return "Key has no credits (402). Add credits on openrouter.ai.";
    if (msg.includes("(429)")) return "Rate limited (429). Wait a moment and test again.";
    if (low.includes("abort") || low.includes("timed out") || low.includes("timeout"))
      return "Test timed out. Check your internet connection.";
    if (low.includes("failed to fetch") || low.includes("could not reach"))
      return "Could not reach OpenRouter. Check your internet connection.";
    return msg || "Key test failed.";
  };

  const loadModels = async () => {
    const candidate = key.trim() || orKey;
    if (!candidate) {
      setTestMsg({ kind: "err", text: "Enter a key first." });
      return;
    }
    setLoadingModels(true);
    setTestMsg({ kind: "info", text: "Fetching available models…" });
    try {
      const models = await fetchAIModels(candidate);
      setModelList(models);
      setTestMsg({ kind: "ok", text: `${models.length} models loaded. Pick one above.` });
    } catch (e) {
      setTestMsg({
        kind: "err",
        text: e instanceof Error ? keyTestError(e.message) : "Could not load models.",
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleTestKey = async () => {
    const trimmed = key.trim();
    if (!trimmed) {
      setTestMsg({ kind: "err", text: "Enter a key first." });
      return;
    }
    const model = modelChoice.trim() || DEFAULT_AI_MODEL;
    setTesting(true);
    setTestMsg({ kind: "info", text: `Testing key with ${model}…` });
    try {
      // askAI throws on non-OK responses, so reaching the return means the key works.
      await askAI(trimmed, [], "Reply with the single word: ready", model);
      setKeyTested(true);
      setTestMsg({ kind: "ok", text: `Key works with ${model}. Save it.` });
    } catch (e) {
      setKeyTested(false);
      setTestMsg({
        kind: "err",
        text: e instanceof Error ? keyTestError(e.message) : "Key test failed.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handlePwChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ kind: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ kind: "err", text: "New passwords do not match." });
      return;
    }
    try {
      await onChangePassword(oldPw, newPw);
      setPwMsg({ kind: "ok", text: "Password changed. All data was re-encrypted." });
      setOldPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      setPwMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Password change failed.",
      });
    }
  };

  return (
    <div className="page settings">
      <div className="section-head">
        <div>
          <h2>Settings</h2>
          <p>Your name, your key, your vault.</p>
        </div>
      </div>

      {/* Profile */}
      <section className="card">
        <h3>Profile</h3>
        <div className="field">
          <label htmlFor="profile-name">Your name</label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button className="btn btn-primary" onClick={handleNameSave}>
          Save name
        </button>
        {nameMsg && <p className="form-msg">{nameMsg}</p>}
      </section>

      {/* Penny AI key */}
      <section className="card">
        <h3>Penny AI</h3>
        <p className="hint">
          Add an OpenRouter key to let Penny answer any question with AI. The key is encrypted with
          your password and never leaves your browser.
        </p>
        {orKey && (
          <p className="form-msg ok">
            <Icon name="check" size={14} /> An OpenRouter key is connected.
          </p>
        )}
        <div className="field">
          <label htmlFor="or-key">OpenRouter API key</label>
          <div className="input-row">
            <input
              id="or-key"
              type={showKey ? "text" : "password"}
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                setKeyTested(false);
                setTestMsg(null);
                setKeyMsg(null);
              }}
              placeholder={orKey ? "Enter a new key to replace" : "sk-or-…"}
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
          <label htmlFor="or-model">Model</label>
          <div className="input-row">
            <select
              id="or-model"
              value={modelChoice}
              onChange={(e) => {
                setModelChoice(e.target.value);
                onSetOrModel(e.target.value);
                setKeyTested(false);
                setTestMsg(null);
              }}
            >
              <option value={DEFAULT_AI_MODEL}>{DEFAULT_AI_MODEL} (free router, default)</option>
              {modelList
                .filter((m) => m !== DEFAULT_AI_MODEL)
                .map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              {modelChoice !== DEFAULT_AI_MODEL && !modelList.includes(modelChoice) && (
                <option value={modelChoice}>{modelChoice}</option>
              )}
            </select>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadModels}
              disabled={loadingModels || (!key.trim() && !orKey)}
            >
              {loadingModels ? "Loading…" : "Load models"}
            </button>
          </div>
          <p className="hint">
            Free router picks a free model for you. Load models to see what else your key can use
            before testing.
          </p>
        </div>
        <div className="btn-row">
          <button
            className="btn btn-primary"
            onClick={handleKeySave}
            disabled={!key.trim() || !keyTested}
          >
            Save key
          </button>
          {orKey && (
            <button className="btn btn-ghost" onClick={handleKeyClear}>
              Remove key
            </button>
          )}
          <button
            className="btn btn-secondary"
            onClick={handleTestKey}
            disabled={!key.trim() || testing}
          >
            {testing ? "Testing…" : "Test key"}
          </button>
        </div>
        {keyMsg && <p className="form-msg">{keyMsg}</p>}
        {testMsg && (
          <p
            className={`form-msg ${testMsg.kind === "ok" ? "ok" : testMsg.kind === "err" ? "err" : ""}`}
          >
            {testMsg.text}
          </p>
        )}
      </section>

      {/* Change password */}
      <section className="card">
        <h3>Change password</h3>
        <p className="hint">Changing your password re-encrypts all stored data with the new key.</p>
        <form onSubmit={handlePwChange} className="form">
          <div className="field">
            <label htmlFor="old-pw">Current password</label>
            <input
              id="old-pw"
              type="password"
              value={oldPw}
              onChange={(e) => setOldPw(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <div className="field">
            <label htmlFor="new-pw">New password</label>
            <input
              id="new-pw"
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          <div className="field">
            <label htmlFor="confirm-pw">Confirm new password</label>
            <input
              id="confirm-pw"
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          <button className="btn btn-primary" type="submit">
            Change password
          </button>
        </form>
        {pwMsg && <p className={`form-msg ${pwMsg.kind}`}>{pwMsg.text}</p>}
      </section>

      {/* Session */}
      <section className="card">
        <h3>Session</h3>
        <p className="hint">Lock hides your money until you unlock with your password.</p>
        <div className="btn-row">
          <button className="btn btn-secondary" onClick={onLock}>
            <Icon name="lock" size={16} /> Lock now
          </button>
        </div>
        <h3>Danger zone</h3>
        <p className="hint">
          Erase everything deletes your vault, your OpenRouter key and your session. It cannot be
          undone.
        </p>
        {eraseArmed ? (
          <div className="btn-row">
            <button className="btn btn-danger" onClick={onEraseAll}>
              Yes, erase everything
            </button>
            <button className="btn btn-ghost" onClick={() => setEraseArmed(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn btn-danger" onClick={() => setEraseArmed(true)}>
            <Icon name="trash" size={16} /> Erase all data
          </button>
        )}
      </section>
    </div>
  );
}
