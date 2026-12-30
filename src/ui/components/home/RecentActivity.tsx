import type { FinancialData } from "../../../core/types";
import { dateLabel, fmtSigned } from "../../../core/format";
import { ASSET_TYPE_META, CATEGORY_META } from "../Icon";

export function RecentActivity({
  data,
  onViewAll,
}: {
  data: FinancialData;
  onViewAll: () => void;
}) {
  const recent = [
    ...data.assets.map((a) => ({
      when: a.createdAt,
      title: a.name,
      amount: a.value,
      kind: "asset" as const,
    })),
    ...data.expenses.map((e) => ({
      when: e.date,
      title: e.description,
      amount: -e.amount,
      kind: "expense" as const,
    })),
  ]
    .sort((x, y) => {
      const dateCompare = y.when.localeCompare(x.when);
      if (dateCompare !== 0) return dateCompare;
      // Same date: assets (income) before expenses, stable within a kind.
      if (x.kind === y.kind) return 0;
      return x.kind === "asset" ? -1 : 1;
    })
    .slice(0, 5);

  return (
    <>
      <div className="section-head">
        <div>
          <h3>Recent activity</h3>
        </div>
        <button className="btn btn-ghost" onClick={onViewAll}>
          View all
        </button>
      </div>
      <div className="list">
        {recent.length === 0 ? (
          <div className="empty">
            No activity yet. Add an asset or log an expense to get started.
          </div>
        ) : (
          recent.map((r) => (
            <div key={r.when + r.title} className="list-item">
              <div className="list-main">
                <span className="list-icon">
                  {r.kind === "asset"
                    ? ASSET_TYPE_META[data.assets.find((a) => a.name === r.title)?.type ?? "cash"]
                        .icon
                    : CATEGORY_META[
                        data.expenses.find((e) => e.description === r.title)?.category ?? "other"
                      ].icon}
                </span>
                <span className="list-title">{r.title}</span>
                <span className="list-meta">{dateLabel(r.when)}</span>
              </div>
              <span className={`list-amount ${r.kind === "asset" ? "" : "negative"}`}>
                {fmtSigned(r.amount)}
              </span>
            </div>
          ))
        )}
      </div>
    </>
  );
}
