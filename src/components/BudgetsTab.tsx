// src/components/BudgetsTab.tsx
// Monthly budget view: four categories (income / fixed spend / variable spend / savings & debt)
// with Budgeted vs Actual vs Variance, plus bold Totals and Surplus rows.
// Replaces the removed Assets and Expenses tabs.
import { useState } from "react";
import { Icon, type IconName } from "./Icon";
import type { FinancialData, BudgetLine } from "../types";
import { fmtMoney, fmtSigned } from "../utils/format";

type BudgetCategory = "income" | "fixed-spend" | "variable-spend" | "savings-debt";

interface BudgetRow {
  id: string;
  category: BudgetCategory;
  item: string;
  budgeted: number;
  actual: number;
  notes?: string;
}

const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  income: "Income",
  "fixed-spend": "Fixed spend",
  "variable-spend": "Variable spend",
  "savings-debt": "Savings & debt",
};

const CATEGORY_ICONS: Record<BudgetCategory, IconName> = {
  income: "trend",
  "fixed-spend": "bolt",
  "variable-spend": "receipt",
  "savings-debt": "wallet",
};

// Fixed-spend expense categories
const FIXED_SPEND_CATEGORIES = new Set([
  "housing",
  "utilities",
  "transport",
  "subscriptions",
  "health",
]);

// Variable-spend expense categories
const VARIABLE_SPEND_CATEGORIES = new Set([
  "food",
  "clothes",
  "entertainment",
  "education",
  "other",
]);

// Income asset types
const INCOME_ASSET_TYPES = new Set(["cash", "savings"]);

// Savings & debt asset types
const SAVINGS_DEBT_ASSET_TYPES = new Set(["savings", "investments"]);

const CATEGORY_ORDER: Record<BudgetCategory, number> = {
  income: 0,
  "fixed-spend": 1,
  "variable-spend": 2,
  "savings-debt": 3,
};

export function BudgetsTab({
  data,
  onAdd,
  onAddExpense,
  onSaveBudgetLine,
}: {
  data: FinancialData;
  onAdd: () => void;
  onAddExpense: () => void;
  onSaveBudgetLine: (line: BudgetLine) => void;
}) {
  const [budgetLines, setBudgetLines] = useState<BudgetLine[]>(
    data.budgetLines.length > 0 ? [...data.budgetLines] : defaultBudgetLines(),
  );
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));

  // Compute actuals for the selected month
  const rows = computeBudgetRows(data, budgetLines, month);

  const totalBudgeted = rows.reduce((s, r) => s + r.budgeted, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);
  const surplus = totalBudgeted - totalActual;

  // Category subtotals
  const catMap: Record<BudgetCategory, { budgeted: number; actual: number }> = {
    income: { budgeted: 0, actual: 0 },
    "fixed-spend": { budgeted: 0, actual: 0 },
    "variable-spend": { budgeted: 0, actual: 0 },
    "savings-debt": { budgeted: 0, actual: 0 },
  };
  for (const r of rows) {
    catMap[r.category].budgeted += r.budgeted;
    catMap[r.category].actual += r.actual;
  }

  const handleBudgetedChange = (id: string, value: string) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setBudgetLines((prev) => prev.map((l) => (l.id === id ? { ...l, budgeted: parsed } : l)));
    const line = budgetLines.find((l) => l.id === id);
    if (line) {
      onSaveBudgetLine({ ...line, budgeted: parsed });
    }
  };

  const handleItemChange = (id: string, value: string) => {
    setBudgetLines((prev) => prev.map((l) => (l.id === id ? { ...l, item: value.trim() } : l)));
  };

  const handleAddLine = () => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const newLine: BudgetLine = {
      id,
      category: "variable-spend",
      item: "",
      budgeted: 0,
      notes: "",
    };
    setBudgetLines((prev) => [...prev, newLine]);
  };

  const surplusVerdict =
    surplus > 0
      ? `You're ${fmtMoney(surplus)} under budget this month — great job!`
      : surplus < 0
        ? `You're ${fmtMoney(Math.abs(surplus))} over budget this month.`
        : "You're exactly on budget this month.";

  const surplusClass = surplus > 0 ? "surplus-positive" : surplus < 0 ? "surplus-negative" : "";

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Budgets</h2>
          <p>
            Plan your month across four categories. Budgeted is what you plan; Actual is what
            happened. Variance = Budgeted − Actual.
          </p>
        </div>
        <div className="btn-row" style={{ margin: 0 }}>
          <button className="btn btn-primary btn-expand" onClick={onAdd}>
            <Icon name="wallet" size={16} /> Add income/asset
          </button>
          <button className="btn btn-primary btn-expand" onClick={onAddExpense}>
            <Icon name="receipt" size={16} /> Log expense
          </button>
        </div>
      </div>

      {/* Month selector (time travel) */}
      <div className="field" style={{ marginBottom: "1rem" }}>
        <label>Month</label>
        <input
          type="month"
          value={month}
          onChange={(_e) => setMonth((_e.target as HTMLInputElement).value)}
          required
        />
        <p className="time-travel-cue">
          Pick any month to see its budget vs actuals. Future months show projections based on your
          current run-rate.
        </p>
      </div>

      {/* Budget table */}
      <section className="card">
        <table className="budget-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Item</th>
              <th>Budgeted</th>
              <th>Actual</th>
              <th>Variance</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(CATEGORY_ORDER).map((catKey) => {
              const cat = catKey as BudgetCategory;
              const catRows = rows.filter((r) => r.category === cat);
              if (catRows.length === 0) return null;
              return (
                <>
                  <tr key={`cat-${cat}`} className="category-row">
                    <td colSpan={6}>
                      <span style={{ marginRight: "0.5rem" }}>
                        <Icon name={CATEGORY_ICONS[cat]} size={14} />
                      </span>
                      {CATEGORY_LABELS[cat]}
                    </td>
                  </tr>
                  {catRows.map((r) => (
                    <tr key={r.id}>
                      <td className="budget-category-cell">{CATEGORY_LABELS[r.category]}</td>
                      <td>
                        <input
                          className="budget-item-input"
                          type="text"
                          value={r.item}
                          onChange={(_e) =>
                            handleItemChange(r.id, (_e.target as HTMLInputElement).value)
                          }
                          placeholder="Item name"
                        />
                      </td>
                      <td>
                        <input
                          className="budget-input"
                          type="number"
                          min="0"
                          step="0.01"
                          value={r.budgeted}
                          onChange={(_e) =>
                            handleBudgetedChange(r.id, (_e.target as HTMLInputElement).value)
                          }
                        />
                      </td>
                      <td className="budget-actual-cell">{fmtMoney(r.actual)}</td>
                      <td
                        className={
                          r.budgeted - r.actual >= 0 ? "variance-positive" : "variance-negative"
                        }
                      >
                        {fmtSigned(r.budgeted - r.actual)}
                      </td>
                      <td className="budget-notes-cell">{r.notes || "—"}</td>
                    </tr>
                  ))}
                  <tr key={`cat-total-${cat}`} className="total-row">
                    <td colSpan={2}>{CATEGORY_LABELS[cat]} total</td>
                    <td className="budget-actual-cell">{fmtMoney(catMap[cat].budgeted)}</td>
                    <td className="budget-actual-cell">{fmtMoney(catMap[cat].actual)}</td>
                    <td
                      className={
                        catMap[cat].budgeted - catMap[cat].actual >= 0
                          ? "variance-positive"
                          : "variance-negative"
                      }
                    >
                      {fmtSigned(catMap[cat].budgeted - catMap[cat].actual)}
                    </td>
                    <td />
                  </tr>
                </>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="total-row">
              <td colSpan={2}>Total</td>
              <td className="budget-actual-cell">{fmtMoney(totalBudgeted)}</td>
              <td className="budget-actual-cell">{fmtMoney(totalActual)}</td>
              <td className={surplus >= 0 ? "variance-positive" : "variance-negative"}>
                {fmtSigned(surplus)}
              </td>
              <td />
            </tr>
            <tr className={`surplus-row ${surplusClass}`}>
              <td colSpan={2}>Surplus</td>
              <td colSpan={2} className="budget-actual-cell">
                {fmtMoney(surplus)}
              </td>
              <td colSpan={2} className="budget-actual-cell">
                {fmtSigned(surplus)}
              </td>
            </tr>
          </tfoot>
        </table>

        <p className="hint" style={{ marginTop: "0.5rem" }}>
          {surplusVerdict}
        </p>

        <div className="btn-row" style={{ marginTop: "0.75rem" }}>
          <button className="btn btn-secondary" onClick={handleAddLine}>
            <Icon name="plus" size={14} /> Add budget line
          </button>
          <button className="btn btn-ghost" onClick={() => setBudgetLines(defaultBudgetLines())}>
            Reset to defaults
          </button>
        </div>
      </section>
    </div>
  );
}

function defaultBudgetLines(): BudgetLine[] {
  return [
    {
      id: "b1",
      category: "income",
      item: "Allowance / part-time job",
      budgeted: 0,
      notes: "Money coming in this month",
    },
    {
      id: "b2",
      category: "fixed-spend",
      item: "Phone bill",
      budgeted: 0,
      notes: "Monthly fixed cost",
    },
    {
      id: "b3",
      category: "fixed-spend",
      item: "Transport / fuel",
      budgeted: 0,
      notes: "Getting around",
    },
    {
      id: "b4",
      category: "variable-spend",
      item: "Food & snacks",
      budgeted: 0,
      notes: "Groceries and treats",
    },
    {
      id: "b5",
      category: "variable-spend",
      item: "Fun & entertainment",
      budgeted: 0,
      notes: "Games, movies, outings",
    },
    {
      id: "b6",
      category: "savings-debt",
      item: "Savings goal",
      budgeted: 0,
      notes: "Pay yourself first",
    },
  ];
}

function computeBudgetRows(
  data: FinancialData,
  budgetLines: BudgetLine[],
  month: string,
): BudgetRow[] {
  const rows: BudgetRow[] = [];

  for (const line of budgetLines) {
    let actual = 0;

    switch (line.category) {
      case "income":
        actual = data.assets
          .filter((a) => INCOME_ASSET_TYPES.has(a.type as any))
          .filter((a) => (a.createdAt || "").slice(0, 7) === month)
          .reduce((s, a) => s + a.value, 0);
        break;
      case "fixed-spend":
        actual = data.expenses
          .filter((e) => FIXED_SPEND_CATEGORIES.has(e.category))
          .filter((e) => (e.date || "").slice(0, 7) === month)
          .reduce((s, e) => s + e.amount, 0);
        break;
      case "variable-spend":
        actual = data.expenses
          .filter((e) => VARIABLE_SPEND_CATEGORIES.has(e.category))
          .filter((e) => (e.date || "").slice(0, 7) === month)
          .reduce((s, e) => s + e.amount, 0);
        break;
      case "savings-debt":
        const savings = data.assets
          .filter((a) => SAVINGS_DEBT_ASSET_TYPES.has(a.type as any))
          .filter((a) => (a.createdAt || "").slice(0, 7) === month)
          .reduce((s, a) => s + a.value, 0);
        const debt = data.expenses
          .filter((e) => ["housing", "transport"].includes(e.category))
          .filter((e) => (e.date || "").slice(0, 7) === month)
          .reduce((s, e) => s + e.amount, 0);
        actual = savings + debt;
        break;
    }

    rows.push({
      id: line.id,
      category: line.category,
      item: line.item,
      budgeted: line.budgeted,
      actual,
      notes: line.notes,
    });
  }

  return rows.sort(
    (a, b) =>
      CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || a.item.localeCompare(b.item),
  );
}
