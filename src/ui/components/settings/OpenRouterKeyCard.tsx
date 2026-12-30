import { DEFAULT_AI_MODEL } from "../../../core/coach";
import { Icon } from "../Icon";
import type { OpenRouterKeyController } from "./useOpenRouterKey";

export function OpenRouterKeyCard({
  orKey,
  ai,
}: {
  orKey: string | null;
  ai: OpenRouterKeyController;
}) {
  return (
    <section className="card">
      <h3>Coach Kanaku</h3>
      <p className="hint">
        Add an OpenRouter key to let Coach Kanaku answer any question with AI. The key is encrypted
        with your password and never leaves your browser.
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
            type={ai.showKey ? "text" : "password"}
            value={ai.key}
            onChange={(e) => ai.onKeyChange(e.target.value)}
            placeholder={orKey ? "Enter a new key to replace" : "sk-or-…"}
            autoComplete="off"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle key visibility"
            onClick={ai.toggleShowKey}
          >
            <Icon name={ai.showKey ? "eye-off" : "eye"} size={18} />
          </button>
        </div>
      </div>
      <div className="field">
        <label htmlFor="or-model">Model</label>
        <div className="input-row">
          <select
            id="or-model"
            value={ai.modelChoice}
            onChange={(e) => ai.onModelChange(e.target.value)}
          >
            <option value={DEFAULT_AI_MODEL}>{DEFAULT_AI_MODEL} (free router, default)</option>
            {ai.modelList
              .filter((m) => m !== DEFAULT_AI_MODEL)
              .map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            {ai.modelChoice !== DEFAULT_AI_MODEL && !ai.modelList.includes(ai.modelChoice) && (
              <option value={ai.modelChoice}>{ai.modelChoice}</option>
            )}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={ai.loadModels}
            disabled={!ai.canLoadModels}
          >
            {ai.loadingModels ? "Loading…" : "Load models"}
          </button>
        </div>
        <p className="hint">
          Free router picks a free model for you. Load models to see what else your key can use
          before testing.
        </p>
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={ai.handleKeySave} disabled={!ai.canSaveKey}>
          Save key
        </button>
        {orKey && (
          <button className="btn btn-ghost" onClick={ai.handleKeyClear}>
            Remove key
          </button>
        )}
        <button className="btn btn-secondary" onClick={ai.handleTestKey} disabled={!ai.canTestKey}>
          {ai.testing ? "Testing…" : "Test key"}
        </button>
      </div>
      {ai.keyMsg && <p className="form-msg">{ai.keyMsg}</p>}
      {ai.testMsg && (
        <p
          className={`form-msg ${ai.testMsg.kind === "ok" ? "ok" : ai.testMsg.kind === "err" ? "err" : ""}`}
        >
          {ai.testMsg.text}
        </p>
      )}
    </section>
  );
}
