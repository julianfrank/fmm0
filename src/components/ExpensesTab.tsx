// src/components/ExpensesTab.tsx
import { useState } from "react";
import type { FinancialData, Expense } from "../types";
import { CATEGORY_META, Icon } from "./Icon";

export function ExpensesTab({
  data,
  onAdd,
  onEdit,
  onDelete,
}: {
  data: FinancialData;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const total = data.expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Expenses</h2>
          <p>
            {data.expenses.length} expense(s) — {total.toLocaleString()} total
          </p>
        </div>
        <button className="btn btn-primary" onClick={onAdd}>
          Log expense
        </button>
      </div>

      {data.expenses.length === 0 ? (
        <div className="empty">No expenses yet. Tap “Log expense” to get started.</div>
      ) : (
        <div className="list">
          {data.expenses.map((exp) => {
            const catMeta = CATEGORY_META[exp.category];
            const confirming = confirmId === exp.id;
            return (
              <div key={exp.id} className="list-item card-row">
                <div className="item-main">
                  <span className="item-icon">
                    <Icon name={catMeta.icon} size={18} />
                  </span>
                  <span className="item-title">{exp.description}</span>
                  <span className="item-meta">{catMeta.label}</span>
                </div>
                <div className="item-amount">
                  {exp.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
                <div className="item-actions">
                  {confirming ? (
                    <>
                      <button
                        className="icon-btn"
                        aria-label="Confirm delete"
                        onClick={() => onDelete(exp.id)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Cancel"
                        onClick={() => setConfirmId(null)}
                      >
                        <Icon name="close" size={18} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="icon-btn"
                        aria-label="Edit expense"
                        onClick={() => onEdit(exp)}
                      >
                        <Icon name="pencil" size={18} />
                      </button>
                      <button
                        className="icon-btn"
                        aria-label="Delete expense"
                        onClick={() => setConfirmId(exp.id)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
