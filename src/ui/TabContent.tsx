// src/ui/TabContent.tsx
import type { FinancialData } from "../core/types";
import type { AppController } from "../core/controller";
import { HomeTab } from "./components/HomeTab";
import { BudgetsTab } from "./components/BudgetsTab";
import { GoalsTab } from "./components/GoalsTab";
import { CoachTab } from "./components/CoachTab";
import { SettingsTab } from "./components/SettingsTab";
import type { Tab } from "./types";

/** Renders the active content tab inside `<main className="app-content">`. */
export function TabContent({
  activeTab,
  data,
  controller,
  onTab,
}: {
  activeTab: Tab;
  data: FinancialData;
  controller: AppController;
  onTab: (tab: Tab) => void;
}) {
  const { showToast, finance, sheets, session, coach, importExport } = controller;
  const state = controller.getSnapshot();
  const aiConfigured = state.aiConfigured;

  const handleManualSave = (entry: {
    type: "income" | "expense" | "asset";
    amount: number;
    category: string;
    description: string;
    date: string;
    note?: string;
    account?: string;
    memberName?: string;
  }) => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const createdAt = entry.date + "T00:00:00Z";
    const memberName = entry.memberName?.trim() || null;
    if (entry.type === "asset") {
      void finance
        .addAsset({
          id,
          name: entry.description,
          type: entry.category as any,
          value: entry.amount,
          note: entry.note,
          createdAt,
          memberName,
        })
        .then(() => showToast("Asset added."));
    } else if (entry.type === "income") {
      // Income increases what you own - track as a cash/savings asset.
      void finance
        .addAsset({
          id,
          name: entry.description,
          type: "cash",
          value: entry.amount,
          note: entry.note ?? "Income",
          createdAt,
          memberName,
        })
        .then(() => showToast("Income added."));
    } else {
      void finance
        .addExpense({
          id,
          category: entry.category as any,
          amount: entry.amount,
          description: entry.description,
          date: entry.date,
          createdAt,
          memberName,
        })
        .then(() => showToast("Expense logged."));
    }
  };

  return (
    <>
      {activeTab === "home" && (
        <HomeTab
          data={data}
          statement={state.statement}
          history={state.history}
          aiConfigured={aiConfigured}
          coach={coach}
          importExport={importExport}
          onTab={(t) => onTab(t as Tab)}
          onImportRecords={(records) => finance.importRecords(records)}
          notify={showToast}
          onManualSave={handleManualSave}
        />
      )}
      {activeTab === "budgets" && (
        <BudgetsTab
          data={data}
          onAdd={() => sheets.openAssetSheet()}
          onAddExpense={() => sheets.openExpenseSheet()}
          onSaveBudgetLine={() => {
            // Budget lines are managed inline in BudgetsTab
            showToast("Budget updated.");
          }}
        />
      )}
      {activeTab === "goals" && (
        <GoalsTab
          data={data}
          onAddGoal={() => {
            showToast("Goal creation coming via Manual Entry.");
          }}
        />
      )}
      {activeTab === "coach" && (
        <CoachTab
          aiConfigured={aiConfigured}
          coach={coach}
          notify={showToast}
          className="page-coach"
        />
      )}
      {activeTab === "settings" && (
        <SettingsTab
          profile={data.profile ?? { name: "" }}
          data={data}
          primaryProvider={data.primaryProvider ?? null}
          orKey={data.orKey ?? null}
          orModel={data.orModel ?? null}
          aiVerification={state.aiVerification}
          settings={controller.settings}
          browserAi={controller.browserAi}
          importExport={importExport}
          onRename={(name) => finance.onRename(name)}
          onSetOrKey={(key) => finance.onSetOrKey(key)}
          onSetOrModel={(model) => finance.onSetOrModel(model)}
          onSetPrimaryProvider={(provider) => finance.onSetPrimaryProvider(provider)}
          onChangePassword={(oldPw, newPw) => finance.handleChangePassword(oldPw, newPw)}
          onLock={() => session.handleLock()}
          onEraseAll={() => session.handleEraseAll()}
          onImportData={(raw, password) => finance.importData(raw, password)}
          onRenameMember={(memberId, friendlyName) => finance.renameMember(memberId, friendlyName)}
          onMergeMembers={(sourceId, targetId, friendlyName) =>
            finance.mergeMembers(sourceId, targetId, friendlyName)
          }
        />
      )}
    </>
  );
}
