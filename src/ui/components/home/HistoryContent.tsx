// src/components/home/HistoryContent.tsx
// History tab: Recent Activity + Monthly History + net-worth trend + asset list + expense breakdown by category.
import type { FinancialData } from "../../../core/types";
import type { MonthlyStatement } from "../../../core/controller";
import { deriveAssets, deriveExpenses } from "../../../core/controller";
import { dateLabel, fmtMoney, monthLabel } from "../../format";
import { CATEGORY_META, ASSET_TYPE_META, Icon } from "../Icon";

export function HistoryContent({
  data,
  statement,
}: {
  data: FinancialData;
  statement: MonthlyStatement | null;
}) {
  const assets = deriveAssets(data);
  const expenses = deriveExpenses(data);

  // Recent activity (latest 10)
  const recent = [
    ...assets.map((a) => ({
      when: a.createdAt,
      title: a.name,
      amount: a.value,
      kind: "asset" as const,
      icon: ASSET_TYPE_META[a.type].icon,
    })),
    ...expenses.map((e) => ({
      when: e.date || e.createdAt || "",
      title: e.description,
      amount: -e.amount,
      kind: "expense" as const,
      icon: CATEGORY_META[e.category].icon,
    })),
  ]
    .sort((x, y) => String(y.when).localeCompare(String(x.when)))
    .slice(0, 10);

  // Monthly history (newest first)
  const history = [...data.networthHistory].sort((a, b) => b.month.localeCompare(a.month));

  // Expense breakdown by category (this month)
  if (!statement) {
    return (
      <section className="card">
        <h3>History</h3>
        <div className="empty">No data yet.</div>
      </section>
    );
  }
  const thisMonth = statement.month;
  const monthlyExpenses = expenses.filter((e) => (e.date || "").slice(0, 7) === thisMonth);
  const byCategory = monthlyExpenses.reduce<Record<string, { total: number; count: number }>>(
    (acc, e) => {
      if (!acc[e.category]) acc[e.category] = { total: 0, count: 0 };
      acc[e.category].total += e.amount;
      acc[e.category].count += 1;
      return acc;
    },
    {},
  );
  const categoryRows = Object.entries(byCategory)
    .map(([cat, v]) => ({
      cat,
      total: v.total,
      count: v.count,
      icon: CATEGORY_META[cat as keyof typeof CATEGORY_META]?.icon ?? "box",
    }))
    .sort((a, b) => b.total - a.total);

  // Asset list
  const assetRows = [...assets].sort((a, b) => b.value - a.value);

  return (
    <section className="card">
      <h3>History</h3>
      <p className="hint">
        Your activity, monthly net worth, what you own, and where this month's money went.
      </p>

      {/* Recent activity */}
      <div className="section-head">
        <div>
          <h4 style={{ margin: 0, fontSize: "1rem" }}>Recent activity</h4>
        </div>
      </div>
      <div className="list">
        {recent.length === 0 ? (
          <div className="empty">No activity yet. Import a statement or add an entry manually.</div>
        ) : (
          recent.map((r) => (
            <div key={r.when + r.title} className="list-item">
              <div className="list-icon">
                <Icon name={r.icon} size={16} />
              </div>
              <div className="list-main">
                <span className="list-title">{r.title}</span>
                <span className="list-meta">{dateLabel(r.when)}</span>
              </div>
              <span className={`list-amount ${r.kind === "expense" ? "negative" : ""}`}>
                {r.kind === "asset" ? "+" : "−"}
                {fmtMoney(Math.abs(r.amount))}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Monthly history */}
      <div className="section-head" style={{ marginTop: "1.25rem" }}>
        <div>
          <h4 style={{ margin: 0, fontSize: "1rem" }}>Monthly net worth</h4>
        </div>
      </div>
      <div className="list">
        {history.length === 0 ? (
          <div className="empty">No months yet.</div>
        ) : (
          history.map((h) => (
            <div key={h.month} className="list-item">
              <div className="list-main">
                <span className="list-title">{monthLabel(h.month)}</span>
                <span className="list-meta">
                  Net worth {h.month === thisMonth ? "(this month)" : ""}
                </span>
              </div>
              <span className="list-amount">{fmtMoney(h.networth)}</span>
            </div>
          ))
        )}
      </div>

      {/* Expense breakdown by category */}
      <div className="section-head" style={{ marginTop: "1.25rem" }}>
        <div>
          <h4 style={{ margin: 0, fontSize: "1rem" }}>Spent this month, by category</h4>
        </div>
      </div>
      <div className="list">
        {categoryRows.length === 0 ? (
          <div className="empty">No spending this month yet.</div>
        ) : (
          categoryRows.map((row) => (
            <div key={row.cat} className="list-item">
              <div className="list-icon">
                <Icon name={row.icon} size={16} />
              </div>
              <div className="list-main">
                <span className="list-title">
                  {row.cat.charAt(0).toUpperCase() + row.cat.slice(1)}
                </span>
                <span className="list-meta">
                  {row.count} transaction{row.count !== 1 ? "s" : ""}
                </span>
              </div>
              <span className="list-amount negative">−{fmtMoney(row.total)}</span>
            </div>
          ))
        )}
      </div>

      {/* Asset list */}
      <div className="section-head" style={{ marginTop: "1.25rem" }}>
        <div>
          <h4 style={{ margin: 0, fontSize: "1rem" }}>What you own</h4>
        </div>
      </div>
      <div className="list">
        {assetRows.length === 0 ? (
          <div className="empty">No assets yet.</div>
        ) : (
          assetRows.map((a) => (
            <div key={a.id} className="list-item">
              <div className="list-icon">
                <Icon name={ASSET_TYPE_META[a.type].icon} size={16} />
              </div>
              <div className="list-main">
                <span className="list-title">{a.name}</span>
                <span className="list-meta">{ASSET_TYPE_META[a.type].label}</span>
              </div>
              <span className="list-amount">{fmtMoney(a.value)}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
