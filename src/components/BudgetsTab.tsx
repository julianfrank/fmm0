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
        <p className="hint">
          Pick any month to see its budget vs actuals. Future months show projections based on your
          current run-rate.
        </p>
      </div>

      {/* Budget table */}
      <section className="card">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Category
              </th>
              <th
                style={{
                  textAlign: "left",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Item
              </th>
              <th
                style={{
                  textAlign: "right",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Budgeted
              </th>
              <th
                style={{
                  textAlign: "right",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Actual
              </th>
              <th
                style={{
                  textAlign: "right",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Variance
              </th>
              <th
                style={{
                  textAlign: "left",
                  padding: "0.75rem",
                  borderBottom: "2px solid var(--border)",
                }}
              >
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.values(CATEGORY_ORDER).map((_order, idx) => {
              const cat = Object.keys(CATEGORY_ORDER)[idx] as BudgetCategory;
              const catRows = rows.filter((r) => r.category === cat);
              if (catRows.length === 0) return null;
              return (
                <>
                  <tr key={`cat-${cat}`}>
                    <td
                      colSpan={6}
                      style={{
                        padding: "0.625rem 0.75rem",
                        background: "var(--border)",
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      <span style={{ marginRight: "0.5rem" }}>
                        <Icon name={CATEGORY_ICONS[cat]} size={14} />
                      </span>
                      {CATEGORY_LABELS[cat]}
                    </td>
                  </tr>
                  {catRows.map((r) => (
                    <tr key={r.id}>
                      <td
                        style={{
                          padding: "0.5rem 0.75rem",
                          fontSize: "0.875rem",
                          color: "var(--muted)",
                        }}
                      >
                        {CATEGORY_LABELS[r.category]}
                      </td>
                      <td style={{ padding: "0.5rem 0.75rem" }}>
                        <input
                          type="text"
                          value={r.item}
                          onChange={(_e) => {}}
                          disabled
                          style={{
                            width: "100%",
                            border: "none",
                            background: "transparent",
                            fontFamily: "inherit",
                            fontSize: "0.9375rem",
                          }}
                        />
                      </td>
                      <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={r.budgeted}
                          onChange={(_e) =>
                            handleBudgetedChange(r.id, (_e.target as HTMLInputElement).value)
                          }
                          style={{
                            width: "100%",
                            textAlign: "right",
                            border: "1px solid var(--border)",
                            borderRadius: "6px",
                            padding: "0.25rem 0.5rem",
                            fontSize: "0.875rem",
                          }}
                        />
                      </td>
                      <td
                        style={{ padding: "0.5rem 0.75rem", textAlign: "right", fontWeight: 500 }}
                      >
                        {fmtMoney(r.actual)}
                      </td>
                      <td
                        style={{
                          padding: "0.5rem 0.75rem",
                          textAlign: "right",
                          fontWeight: 500,
                          color: r.budgeted - r.actual >= 0 ? "#15803d" : "#b91c1c",
                        }}
                      >
                        {fmtSigned(r.budgeted - r.actual)}
                      </td>
                      <td
                        style={{
                          padding: "0.5rem 0.75rem",
                          fontSize: "0.8125rem",
                          color: "var(--muted)",
                        }}
                      >
                        {r.notes || "—"}
                      </td>
                    </tr>
                  ))}
                  <tr key={`cat-total-${cat}`}>
                    <td
                      colSpan={2}
                      style={{
                        padding: "0.5rem 0.75rem",
                        fontWeight: 600,
                        borderTop: "1px solid var(--border)",
                      }}
                    >
                      {CATEGORY_LABELS[cat]} total
                    </td>
                    <td
                      style={{
                        padding: "0.5rem 0.75rem",
                        textAlign: "right",
                        fontWeight: 600,
                        borderTop: "1px solid var(--border)",
                      }}
                    >
                      {fmtMoney(catMap[cat].budgeted)}
                    </td>
                    <td
                      style={{
                        padding: "0.5rem 0.75rem",
                        textAlign: "right",
                        fontWeight: 600,
                        borderTop: "1px solid var(--border)",
                      }}
                    >
                      {fmtMoney(catMap[cat].actual)}
                    </td>
                    <td
                      style={{
                        padding: "0.5rem 0.75rem",
                        textAlign: "right",
                        fontWeight: 600,
                        borderTop: "1px solid var(--border)",
                        color:
                          catMap[cat].budgeted - catMap[cat].actual >= 0 ? "#15803d" : "#b91c1c",
                      }}
                    >
                      {fmtSigned(catMap[cat].budgeted - catMap[cat].actual)}
                    </td>
                    <td
                      style={{ padding: "0.5rem 0.75rem", borderTop: "1px solid var(--border)" }}
                    />
                  </tr>
                </>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td
                colSpan={2}
                style={{
                  padding: "0.75rem",
                  fontWeight: 700,
                  borderTop: "2px solid var(--border)",
                }}
              >
                Total
              </td>
              <td
                style={{
                  padding: "0.75rem",
                  textAlign: "right",
                  fontWeight: 700,
                  borderTop: "2px solid var(--border)",
                }}
              >
                {fmtMoney(totalBudgeted)}
              </td>
              <td
                style={{
                  padding: "0.75rem",
                  textAlign: "right",
                  fontWeight: 700,
                  borderTop: "2px solid var(--border)",
                }}
              >
                {fmtMoney(totalActual)}
              </td>
              <td
                style={{
                  padding: "0.75rem",
                  textAlign: "right",
                  fontWeight: 700,
                  borderTop: "2px solid var(--border)",
                  color: surplus >= 0 ? "#15803d" : "#b91c1c",
                }}
              >
                {fmtSigned(surplus)}
              </td>
              <td style={{ padding: "0.75rem", borderTop: "2px solid var(--border)" }} />
            </tr>
            <tr>
              <td
                colSpan={2}
                style={{
                  padding: "0.75rem",
                  fontWeight: 700,
                  background: surplus >= 0 ? "rgba(21, 128, 61, 0.1)" : "rgba(185, 28, 28, 0.1)",
                }}
              >
                Surplus
              </td>
              <td
                colSpan={2}
                style={{
                  padding: "0.75rem",
                  textAlign: "right",
                  fontWeight: 700,
                  background: surplus >= 0 ? "rgba(21, 128, 61, 0.1)" : "rgba(185, 28, 28, 0.1)",
                }}
              >
                {fmtMoney(surplus)}
              </td>
              <td
                colSpan={2}
                style={{
                  padding: "0.75rem",
                  textAlign: "right",
                  fontWeight: 700,
                  background: surplus >= 0 ? "rgba(21, 128, 61, 0.1)" : "rgba(185, 28, 28, 0.1)",
                }}
              >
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
