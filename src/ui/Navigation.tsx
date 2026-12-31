import { Icon } from "./components/Icon";
import type { Tab, TabItem } from "./types";

type NavProps = {
  visibleTabs: TabItem[];
  activeTab: Tab;
  onTab: (tab: Tab) => void;
  disabledTabs?: Tab[];
};

/** Desktop sidebar navigation. */
export function Sidebar({ visibleTabs, activeTab, onTab, disabledTabs = [] }: NavProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">₹</span>
        <div>
          <h1 className="brand-name">Family Money Manager</h1>
          <p className="brand-sub">Monthly net worth statement</p>
        </div>
      </div>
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
export function TopNav({ visibleTabs, activeTab, onTab, disabledTabs = [] }: NavProps) {
  return (
    <nav className="top-nav" aria-label="Main">
      <div className="top-nav-brand">
        <span className="brand-mark">₹</span>
        <span className="top-nav-title">Family Money Manager</span>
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
