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
      ? `You're ${fmtMoney(surplus)} under budget this month — nice work.`
      : surplus < 0
        ? `You're ${fmtMoney(Math.abs(surplus))} over budget this month.`
        : "You're exactly on budget this month.";

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Budgets</h2>
          <p>
            Plan your month. <strong>Budgeted</strong> is your plan, <strong>Actual</strong> is what
            happened. Variance shows what’s left.
          </p>
        </div>
      </div>

      <div className="budget-controls card">
        <label className="budget-month-label" htmlFor="budget-month">
          Month
          <input
            id="budget-month"
            className="budget-month-input"
            type="month"
            value={month}
            onChange={(_e) => setMonth((_e.target as HTMLInputElement).value)}
            required
          />
        </label>
        <p className="time-travel-cue">
          Pick any month to compare your plan vs actuals. Future months use your current run-rate.
        </p>
      </div>

      <section className="card budget-card">
        <div className="budget-summary">
          <div className="budget-summary-item">
            <span className="budget-summary-label">Budgeted</span>
            <span className="budget-summary-value">{fmtMoney(totalBudgeted)}</span>
          </div>
          <div className="budget-summary-item">
            <span className="budget-summary-label">Actual</span>
            <span className="budget-summary-value">{fmtMoney(totalActual)}</span>
          </div>
          <div className="budget-summary-item">
            <span className="budget-summary-label">Surplus</span>
            <span
              className={`budget-summary-value ${surplus >= 0 ? "variance-positive" : "variance-negative"}`}
            >
              {fmtSigned(surplus)}
            </span>
          </div>
        </div>

        <div className="budget-table-wrap">
          <table className="budget-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="num">Budgeted</th>
                <th className="num">Actual</th>
                <th className="num">Variance</th>
              </tr>
            </thead>
            {Object.keys(CATEGORY_ORDER).map((catKey) => {
              const cat = catKey as BudgetCategory;
              const catRows = rows.filter((r) => r.category === cat);
              if (catRows.length === 0) return null;
              const catVariance = catMap[cat].budgeted - catMap[cat].actual;
              return (
                <tbody key={`cat-${cat}`}>
                  <tr className="category-row">
                    <td colSpan={4}>
                      <span className="category-icon">
                        <Icon name={CATEGORY_ICONS[cat]} size={14} />
                      </span>
                      {CATEGORY_LABELS[cat]}
                    </td>
                  </tr>
                  {catRows.map((r) => (
                    <tr key={r.id}>
                      <td className="budget-item-cell">
                        <input
                          className="budget-item-input"
                          type="text"
                          value={r.item}
                          onChange={(_e) =>
                            handleItemChange(r.id, (_e.target as HTMLInputElement).value)
                          }
                          placeholder="Item name"
                          aria-label={`${CATEGORY_LABELS[r.category]} item name`}
                        />
                        {r.notes ? <span className="budget-note">{r.notes}</span> : null}
                      </td>
                      <td className="num">
                        <input
                          className="budget-input"
                          type="number"
                          min="0"
                          step="0.01"
                          value={r.budgeted}
                          onChange={(_e) =>
                            handleBudgetedChange(r.id, (_e.target as HTMLInputElement).value)
                          }
                          aria-label={`${r.item || CATEGORY_LABELS[r.category]} budgeted amount`}
                        />
                      </td>
                      <td className="num budget-actual-cell budget-actual-cell--muted">—</td>
                      <td className="num budget-actual-cell--muted">—</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td>{CATEGORY_LABELS[cat]} total</td>
                    <td className="num">{fmtMoney(catMap[cat].budgeted)}</td>
                    <td className="num">{fmtMoney(catMap[cat].actual)}</td>
                    <td
                      className={`num ${catVariance >= 0 ? "variance-positive" : "variance-negative"}`}
                    >
                      {fmtSigned(catVariance)}
                    </td>
                  </tr>
                </tbody>
              );
            })}
            <tfoot>
              <tr className="total-row budget-grand-total">
                <td>Total</td>
                <td className="num">{fmtMoney(totalBudgeted)}</td>
                <td className="num">{fmtMoney(totalActual)}</td>
                <td className={`num ${surplus >= 0 ? "variance-positive" : "variance-negative"}`}>
                  {fmtSigned(surplus)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <p
          className={`budget-verdict ${surplus >= 0 ? "budget-verdict--ok" : "budget-verdict--warn"}`}
        >
          {surplusVerdict}
        </p>

        <div className="btn-row budget-actions">
          <button className="btn btn-primary btn-expand" onClick={onAdd}>
            <Icon name="wallet" size={16} /> Add income/asset
          </button>
          <button className="btn btn-primary btn-expand" onClick={onAddExpense}>
            <Icon name="receipt" size={16} /> Log expense
          </button>
          <button className="btn btn-secondary" onClick={handleAddLine}>
            <Icon name="plus" size={14} /> Add budget line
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
