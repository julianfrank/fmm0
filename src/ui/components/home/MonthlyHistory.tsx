import { monthLabel, fmtMoney } from "../../../core/format";

export function MonthlyHistory({
  history,
}: {
  history: Array<{ month: string; totalAssets: number; totalExpenses: number; networth: number }>;
}) {
  const months = history
    .slice()
    .sort((a: { month: string }, b: { month: string }) => a.month.localeCompare(b.month))
    .reverse();

  return (
    <>
      <div className="section-head">
        <div>
          <h3>Monthly history</h3>
        </div>
      </div>
      <div className="list">
        {months.length === 0 ? (
          <div className="empty">No months yet.</div>
        ) : (
          months.map((h) => (
            <div key={h.month} className="list-item">
              <div className="list-main">
                <span className="list-title">{monthLabel(h.month)}</span>
                <span className="list-meta">Net worth for this month</span>
              </div>
              <span className="list-amount">{fmtMoney(h.networth)}</span>
            </div>
          ))
        )}
      </div>
    </>
  );
}
