import { AssetSheet } from "./components/AssetSheet";
import { isAnyProviderConfigured } from "../core/ai";
import { ExpenseSheet } from "./components/ExpenseSheet";
import { Sidebar, TopNav } from "./Navigation";
import { TabContent } from "./TabContent";
import { TABS } from "./types";
import type { Tab } from "./types";
import type { AppController } from "./hooks/useAppController";

/** Main shell: navigation, active tab, bottom sheets, and toast. */
export function AppShell({
  activeTab,
  onTab,
  controller,
}: {
  activeTab: Tab;
  onTab: (tab: Tab) => void;
  controller: AppController;
}) {
  const { toast, session, sheets } = controller;
  const data = session.data;
  if (!data) return null;

  const aiConfigured = isAnyProviderConfigured(data);
  const visibleTabs = TABS.filter((t) => (t.id === "coach" ? aiConfigured : true));
  const active = activeTab === "coach" && !aiConfigured ? "home" : activeTab;

  return (
    <div className={`app-shell ${active === "coach" ? " shell--coach" : ""}`}>
      <Sidebar visibleTabs={visibleTabs} activeTab={active} onTab={onTab} />
      <div className="app-main">
        <TopNav visibleTabs={visibleTabs} activeTab={active} onTab={onTab} />
        <main className="app-content">
          <TabContent activeTab={active} data={data} controller={controller} onTab={onTab} />
        </main>
      </div>
      {sheets.assetSheet.open && (
        <AssetSheet
          open={sheets.assetSheet.open}
          initial={sheets.assetSheet.editing}
          onClose={sheets.closeAssetSheet}
          onSave={sheets.handleAssetSave}
        />
      )}
      {sheets.expenseSheet.open && (
        <ExpenseSheet
          open={sheets.expenseSheet.open}
          initial={sheets.expenseSheet.editing}
          onClose={sheets.closeExpenseSheet}
          onSave={sheets.handleExpenseSave}
        />
      )}
      {toast && (
        <p className="toast" role="status">
          {toast}
        </p>
      )}
    </div>
  );
}
