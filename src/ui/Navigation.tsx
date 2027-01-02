import { Icon } from "./components/Icon";
import type { Tab, TabItem } from "./types";
import type { AiProvider } from "../core/controller";
import { PROVIDER_EMOJI, PROVIDER_SHORT_LABELS } from "../core/controller";

type NavProps = {
  visibleTabs: TabItem[];
  activeTab: Tab;
  onTab: (tab: Tab) => void;
  disabledTabs?: Tab[];
  activeProvider?: AiProvider | null;
};

function ProviderIndicator({
  activeProvider,
  onOpenSettings,
  className = "",
}: {
  activeProvider?: AiProvider | null;
  onOpenSettings: () => void;
  className?: string;
}) {
  const label = activeProvider ? PROVIDER_SHORT_LABELS[activeProvider] : "No AI";
  const icon = activeProvider ? PROVIDER_EMOJI[activeProvider] : "🤖";
  const stateLabel = activeProvider ? `Active AI provider: ${label}` : "No AI provider active";
  return (
    <button
      type="button"
      className={`provider-indicator ${activeProvider ? "is-active" : "is-none"} ${className}`.trim()}
      onClick={onOpenSettings}
      aria-label={`${stateLabel}. Open Settings.`}
      title={`${stateLabel}. Open Settings.`}
    >
      <span className="provider-indicator-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="provider-indicator-label">{label}</span>
    </button>
  );
}

/** Desktop sidebar navigation. */
export function Sidebar({
  visibleTabs,
  activeTab,
  onTab,
  disabledTabs = [],
  activeProvider = null,
}: NavProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">₹</span>
        <div>
          <h1 className="brand-name">Family Money Manager</h1>
          <p className="brand-sub">Monthly net worth statement</p>
        </div>
      </div>
      <ProviderIndicator activeProvider={activeProvider} onOpenSettings={() => onTab("settings")} />
      <nav className="nav" aria-label="Main">
        {visibleTabs.map((t) => {
          const disabled = disabledTabs.includes(t.id);
          return (
            <button
              key={t.id}
              className={t.id === activeTab ? "nav-item active" : "nav-item"}
              onClick={() => onTab(t.id)}
              disabled={disabled}
              aria-disabled={disabled}
              title={disabled ? "AI is unverified. Test an AI provider in Settings." : undefined}
            >
              <Icon name={t.icon} size={20} />
              <span>{t.label}</span>
              {disabled ? (
                <span className="nav-lock" aria-hidden="true">
                  🔒
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

/** Mobile top navigation. */
export function TopNav({
  visibleTabs,
  activeTab,
  onTab,
  disabledTabs = [],
  activeProvider = null,
}: NavProps) {
  return (
    <nav className="top-nav" aria-label="Main">
      <div className="top-nav-brand">
        <span className="brand-mark">₹</span>
        <span className="top-nav-title">Family Money Manager</span>
        <ProviderIndicator
          activeProvider={activeProvider}
          onOpenSettings={() => onTab("settings")}
          className="top-nav-provider"
        />
      </div>
      <div className="top-nav-tabs">
        {visibleTabs.map((t) => {
          const disabled = disabledTabs.includes(t.id);
          return (
            <button
              key={t.id}
              className={t.id === activeTab ? "top-nav-item active" : "top-nav-item"}
              onClick={() => onTab(t.id)}
              disabled={disabled}
              aria-disabled={disabled}
              title={disabled ? "AI is unverified. Test an AI provider in Settings." : undefined}
            >
              <Icon name={t.icon} size={18} />
              <span>{t.label}</span>
              {disabled ? (
                <span className="nav-lock" aria-hidden="true">
                  🔒
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
