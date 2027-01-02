import type { AppController, AiVerificationStatus } from "../../../core/controller";
import { useOpenRouterKey } from "./useOpenRouterKey";
import { OpenRouterKeyCard } from "./OpenRouterKeyCard";
import { BrowserAiCard } from "./BrowserAiCard";
import { ProviderSelectorCard } from "./ProviderSelectorCard";

export function CoachAiCard({
  orKey,
  orModel,
  primaryProvider,
  aiVerification,
  settings,
  browserAi,
  onSetOrKey,
  onSetOrModel,
  onSetPrimaryProvider,
}: {
  orKey: string | null;
  orModel: string | null;
  primaryProvider?: "openrouter" | "browser-ai" | null;
  aiVerification: AiVerificationStatus;
  settings: AppController["settings"];
  browserAi: AppController["browserAi"];
  onSetOrKey: (key: string | null) => void;
  onSetOrModel: (model: string | null) => void;
  onSetPrimaryProvider: (provider: "openrouter" | "browser-ai" | null) => void;
}) {
  const ai = useOpenRouterKey({ orKey, orModel, onSetOrKey, onSetOrModel, settings });
  const hasVerified = aiVerification.openrouterVerified || aiVerification.browserAiVerified;

  return (
    <section className="card ai-card">
      <div className="section-head">
        <div>
          <h3>Coach Kanaku AI</h3>
          <p className="hint">
            {hasVerified
              ? "AI is verified. You can manage providers and priority below."
              : "Test a provider to unlock AI features (Coach, PDF import, Manual Entry AI)."}
          </p>
        </div>
      </div>

      <div className="ai-subcards">
        <OpenRouterKeyCard orKey={orKey} ai={ai} />
        <BrowserAiCard browserAi={browserAi} verified={aiVerification.browserAiVerified} />
        <ProviderSelectorCard
          primaryProvider={primaryProvider}
          aiVerification={aiVerification}
          onSetPrimaryProvider={onSetPrimaryProvider}
        />
      </div>
    </section>
  );
}
