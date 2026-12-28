import { currentStatement } from "../utils/networth";
import { isAnyProviderConfigured } from "../utils/ai";
import type { FinancialData } from "../types";
import { HomeTab } from "../components/HomeTab";
import { AssetsTab } from "../components/AssetsTab";
import { ExpensesTab } from "../components/ExpensesTab";
import { CoachTab } from "../components/CoachTab";
import { SettingsTab } from "../components/SettingsTab";
import type { AppController } from "./useAppController";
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
  const { showToast, finance, sheets, session } = controller;
  const statement = currentStatement(data);
  const history = data.networthHistory;
  const aiConfigured = isAnyProviderConfigured(data);

  return (
    <>
      {activeTab === "home" && (
        <HomeTab
          data={data}
          statement={statement}
          history={history}
          onAddAsset={() => sheets.openAssetSheet()}
          onAddExpense={() => sheets.openExpenseSheet()}
          onAddAllowance={sheets.openAllowanceSheet}
          onTab={(t) => onTab(t as Tab)}
          onImportRecords={finance.importRecords}
          notify={showToast}
        />
      )}
      {activeTab === "assets" && (
        <AssetsTab
          data={data}
          onAdd={() => sheets.openAssetSheet()}
          onEdit={(asset) => sheets.openAssetSheet(asset)}
          onDelete={finance.deleteAsset}
        />
      )}
      {activeTab === "expenses" && (
        <ExpensesTab
          data={data}
          onAdd={() => sheets.openExpenseSheet()}
          onEdit={(expense) => sheets.openExpenseSheet(expense)}
          onDelete={finance.deleteExpense}
        />
      )}
      {activeTab === "coach" && aiConfigured && <CoachTab data={data} notify={showToast} />}
      {activeTab === "settings" && (
        <SettingsTab
          profile={data.profile ?? { name: "" }}
          data={data}
          nvidiaKey={data.nvidiaKey ?? null}
          nvidiaModel={data.nvidiaModel ?? null}
          primaryProvider={data.primaryProvider ?? null}
          orKey={data.orKey ?? null}
          orModel={data.orModel ?? null}
          onRename={finance.onRename}
          onSetOrKey={finance.onSetOrKey}
          onSetOrModel={finance.onSetOrModel}
          onSetNvidiaKey={finance.onSetNvidiaKey}
          onSetNvidiaModel={finance.onSetNvidiaModel}
          onSetPrimaryProvider={finance.onSetPrimaryProvider}
          onChangePassword={finance.handleChangePassword}
          onLock={session.handleLock}
          onEraseAll={session.handleEraseAll}
        />
      )}
    </>
  );
}
