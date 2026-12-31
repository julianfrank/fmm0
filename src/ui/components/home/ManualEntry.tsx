// src/components/home/ManualEntry.tsx
// Unified manual entry: income / expense / asset, plus freeform type-or-speak AI inference.
import { useState, useRef, useCallback } from "react";
import type { AssetType, ExpenseCategory, FinancialData } from "../../../core/types";
import type { AppController } from "../../../core/controller";
import {
  CATEGORY_OPTIONS,
  CATEGORY_META,
  ASSET_TYPE_OPTIONS,
  ASSET_TYPE_META,
  Icon,
} from "../Icon";
import { todayISO } from "../../format";

type ManualType = "income" | "expense" | "asset";
const ENTRY_TYPES: ManualType[] = ["income", "expense", "asset"];

interface ManualEntryProps {
  data: FinancialData;
  aiConfigured: boolean;
  coach: AppController["coach"];
  onSave: (entry: {
    type: ManualType;
    amount: number;
    category: string;
    description: string;
    date: string;
    note?: string;
    account?: string;
    memberName?: string;
  }) => void;
  notify: (msg: string) => void;
}

function categoryLabel(cat: string): string {
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

export function ManualEntry({ data, aiConfigured, coach, onSave, notify }: ManualEntryProps) {
  const [type, setType] = useState<ManualType>("expense");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("other");
  const [assetType, setAssetType] = useState<AssetType>("cash");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [account, setAccount] = useState("");
  const [memberName, setMemberName] = useState("");
  const [freeform, setFreeform] = useState("");
  const [parsing, setParsing] = useState(false);
  const freeformRef = useRef<HTMLTextAreaElement>(null);

  const knownMembers = (data.members || []).map((m) => m.name);

  const trimmedDesc = description.trim();
  const parsedAmt = Number(amount);
  const isValid =
    trimmedDesc.length > 0 && amount.trim() !== "" && Number.isFinite(parsedAmt) && parsedAmt > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSave({
      type,
      amount: parsedAmt,
      category: type === "asset" ? assetType : category,
      description: trimmedDesc,
      date,
      note: note.trim() || undefined,
      account: account.trim() || undefined,
      memberName: memberName.trim() || undefined,
    });
    setDescription("");
    setAmount("");
    setNote("");
    setAccount("");
    setMemberName("");
    setFreeform("");
  };

  const handleFreeformParse = useCallback(async () => {
    const text = freeformRef.current?.value.trim();
    if (!text || !aiConfigured) return;
    setParsing(true);
    try {
      const result = await coach.ask({
        history: [],
        question: `Parse this money entry into JSON. Fields: type (income/expense/asset), amount (number), category (one of: food, transport, education, entertainment, clothes, subscriptions, health, housing, utilities, other, cash, savings, investments, gold, electronics, vehicle, land, building), description (string), date (YYYY-MM-DD, today is ${todayISO()}), note (string or null), account (string or null), memberName (family member name string or null). Return ONLY JSON. Input: "${text}"`,
      });
      const json = JSON.parse(result.text);
      if (json.amount && json.description) {
        setFreeform("");
        setType(json.type === "asset" ? "asset" : json.type === "income" ? "income" : "expense");
        setDescription(String(json.description));
        setAmount(String(json.amount));
        setDate(json.date || todayISO());
        setNote(json.note ?? "");
        setAccount(json.account ?? "");
        setMemberName(json.memberName ?? "");
        if (json.category) {
          if (json.type === "asset") setAssetType(json.category as AssetType);
          else setCategory(json.category as ExpenseCategory);
        }
        notify("Entry parsed from your words. Review and save.");
      }
    } catch {
      notify("Couldn't parse that — try typing the details above.");
    } finally {
      setParsing(false);
    }
  }, [coach, aiConfigured, notify]);

  return (
    <section className="card">
      <h3>Manual entry</h3>
      <p className="hint">
        Add income, an expense, or something you own. Pick a type, fill the details, and save.
      </p>

      {/* Freeform AI inference */}
      <div className="field">
        <label>Or just type/say what happened</label>
        {aiConfigured ? (
          <>
            <textarea
              ref={freeformRef}
              rows={3}
              placeholder="e.g. Spent ₹250 on lunch today, or Got ₹500 allowance, or Bought a phone for ₹20,000"
              value={freeform}
              onChange={(e) => setFreeform(e.target.value)}
            />
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleFreeformParse}
                disabled={parsing || !freeform.trim()}
              >
                {parsing ? "Parsing…" : "Turn this into an entry"}
              </button>
            </div>
          </>
        ) : (
          <p className="hint">
            AI is unverified, so this feature is disabled. Manual-entry AI treatment will be
            introduced soon. Test an AI provider in Settings to enable it.
          </p>
        )}
      </div>

      <div className="field">
        <label>Type</label>
        <div className="chip-row">
          {ENTRY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={type === t ? "chip chip-active" : "chip"}
              onClick={() => setType(t)}
            >
              <Icon
                name={t === "income" ? "trend" : t === "expense" ? "receipt" : "wallet"}
                size={14}
              />
              {categoryLabel(t)}
            </button>
          ))}
        </div>
      </div>

      <div className="form">
        <div className="form-group">
          <label htmlFor="manual-desc">Description</label>
          <input
            id="manual-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was it for?"
            required
          />
        </div>

        {type === "asset" ? (
          <div className="form-group">
            <label>Asset type</label>
            <div className="chip-row">
              {ASSET_TYPE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={assetType === t ? "chip chip-active" : "chip"}
                  onClick={() => setAssetType(t)}
                >
                  <Icon name={ASSET_TYPE_META[t].icon} size={14} />
                  {ASSET_TYPE_META[t].label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="form-group">
            <label>Category</label>
            <div className="chip-row">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={category === c ? "chip chip-active" : "chip"}
                  onClick={() => setCategory(c)}
                >
                  <Icon name={CATEGORY_META[c].icon} size={14} />
                  {CATEGORY_META[c].label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="manual-amount">Amount</label>
          <input
            id="manual-amount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="manual-date">Date</label>
          <input
            id="manual-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="manual-note">Note (optional)</label>
          <input
            id="manual-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything to remember"
          />
        </div>

        <div className="form-group">
          <label htmlFor="manual-account">Account (optional)</label>
          <input
            id="manual-account"
            type="text"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            placeholder="e.g. Savings, Wallet, FD"
          />
        </div>

        <div className="form-group">
          <label htmlFor="manual-member">Family member (optional)</label>
          <input
            id="manual-member"
            type="text"
            list="manual-member-options"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="e.g. Kavya, Aarav, Amma"
          />
          <datalist id="manual-member-options">
            {knownMembers.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <p className="hint">New names are added automatically.</p>
        </div>

        <button type="submit" disabled={!isValid} className="btn-primary" onClick={handleSubmit}>
          {type === "asset"
            ? "Add this"
            : type === "income"
              ? "Log this income"
              : "Log this expense"}
        </button>
      </div>
    </section>
  );
}
