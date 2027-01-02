// src/ui/AppShell.tsx
import { AssetSheet } from "./components/AssetSheet";
import { ExpenseSheet } from "./components/ExpenseSheet";
import { Sidebar, TopNav } from "./Navigation";
import { PwaStatus } from "./PwaStatus";
import { TabContent } from "./TabContent";
import { TABS } from "./types";
import { WebMcpTools } from "./WebMcpTools";
import type { Tab } from "./types";
import type { AppController } from "../core/controller";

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
  const state = controller.getSnapshot();
  const { sheets } = controller;
  const { data, toast, aiConfigured, activeProvider } = state;
  if (!data) return null;

  const visibleTabs = TABS;
  const disabledTabs: Tab[] = aiConfigured ? [] : ["coach"];
  const active = activeTab;

  return (
    <div className={`app-shell ${active === "coach" ? " shell--coach" : ""}`}>
      <WebMcpTools controller={controller} />
      <Sidebar
        visibleTabs={visibleTabs}
        activeTab={active}
        onTab={onTab}
        disabledTabs={disabledTabs}
        activeProvider={activeProvider}
      />
      <div className="app-main">
        <TopNav
          visibleTabs={visibleTabs}
          activeTab={active}
          onTab={onTab}
          disabledTabs={disabledTabs}
          activeProvider={activeProvider}
        />
        <div className="app-pwa-slot">
          <PwaStatus />
        </div>
        <main className="app-content">
          <TabContent activeTab={active} data={data} controller={controller} onTab={onTab} />
        </main>
      </div>
      {state.sheets.asset.open && (
        <AssetSheet
          open={state.sheets.asset.open}
          initial={state.sheets.asset.editing}
          onClose={() => sheets.closeAssetSheet()}
          onSave={(v) => sheets.handleAssetSave(v)}
        />
      )}
      {state.sheets.expense.open && (
        <ExpenseSheet
          open={state.sheets.expense.open}
          initial={state.sheets.expense.editing}
          onClose={() => sheets.closeExpenseSheet()}
          onSave={(v) => sheets.handleExpenseSave(v)}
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
