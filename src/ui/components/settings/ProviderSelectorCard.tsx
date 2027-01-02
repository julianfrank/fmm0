import type { AiProvider, AiVerificationStatus } from "../../../core/controller";
import { PROVIDER_EMOJI, PROVIDER_SHORT_LABELS } from "../../../core/controller";

export function ProviderSelectorCard({
  primaryProvider,
  aiVerification,
  onSetPrimaryProvider,
}: {
  primaryProvider?: AiProvider | null;
  aiVerification: AiVerificationStatus;
  onSetPrimaryProvider: (provider: AiProvider | null) => void;
}) {
  const bothVerified = aiVerification.openrouterVerified && aiVerification.browserAiVerified;
  const value = primaryProvider ?? "auto";

  return (
    <div className="ai-subcard">
      <div className="ai-subcard-head">
        <h4>Provider priority</h4>
        {bothVerified ? (
          <span className="ai-status-pill ok">Ready to choose</span>
        ) : (
          <span className="ai-status-pill">Locked</span>
        )}
      </div>
      <p className="hint">
        Choose which verified provider AI features use first. Auto picks an available verified
        provider and falls back if one fails.
      </p>
      {!bothVerified && (
        <p className="form-msg">
          Test both providers to choose a priority. Until then, FMM uses any verified provider
          automatically.
        </p>
      )}
      <div className="field">
        <label htmlFor="primary-provider">Primary provider</label>
        <select
          id="primary-provider"
          value={value}
          disabled={!bothVerified}
          onChange={(e) => {
            const v = e.target.value;
            onSetPrimaryProvider(v === "openrouter" || v === "browser-ai" ? v : null);
          }}
        >
          <option value="auto">✨ Auto (recommended)</option>
          <option value="openrouter">
            {PROVIDER_EMOJI.openrouter} {PROVIDER_SHORT_LABELS.openrouter} (cloud)
          </option>
          <option value="browser-ai">
            {PROVIDER_EMOJI["browser-ai"]} {PROVIDER_SHORT_LABELS["browser-ai"]} (on-device)
          </option>
        </select>
      </div>
    </div>
  );
}
