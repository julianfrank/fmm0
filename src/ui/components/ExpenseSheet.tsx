// src/components/ExpenseSheet.tsx
// Form for adding/editing an expense, with category option chips

import { useState } from "react";
import type { Expense, ExpenseCategory } from "../../core/types";
import { CATEGORY_OPTIONS, CATEGORY_META, Icon } from "./Icon";
import { todayISO } from "../../core/format";

type Props = {
  open: boolean;
  initial: Expense | null;
  onClose: () => void;
  onSave: (e: Expense) => void;
};

export function ExpenseSheet({ initial, onClose, onSave }: Props) {
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? "other");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [date, setDate] = useState(todayISO());

  const trimmedDesc = description.trim();
  const parsedAmt = Number(amount);
  const isValid =
    trimmedDesc.length > 0 && amount.trim() !== "" && Number.isFinite(parsedAmt) && parsedAmt > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    const newExpense: Expense = {
      id: initial?.id ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
      category,
      amount: parsedAmt,
      description: trimmedDesc,
      date: date,
      createdAt: new Date().toISOString(),
    };
    onSave(newExpense);
    onClose();
  };

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Add Expense">
      <div className="sheet-actions">
        <button className="btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label htmlFor="expense-desc">Description</label>
          <input
            id="expense-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="expense-category">Category</label>
          <div className="chip-row">
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                className={c === category ? "chip chip-active" : "chip"}
                onClick={() => setCategory(c)}
              >
                <Icon name={CATEGORY_META[c].icon} size={14} />
                {CATEGORY_META[c].label}
              </button>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="expense-amount">Amount</label>
          <input
            id="expense-amount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="expense-date">Date</label>
          <input
            id="expense-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <button type="submit" disabled={!isValid} className="btn-primary">
          {initial ? "Update Expense" : "Add Expense"}
        </button>
      </form>
    </div>
  );
}
