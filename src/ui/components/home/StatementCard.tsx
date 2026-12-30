import { monthLabel, fmtMoney, fmtSigned } from "../../../core/format";

export function StatementCard({
  statement,
  history,
}: {
  statement: { month: string; totalAssets: number; spentThisMonth: number; networth: number };
  history: Array<{ month: string; totalAssets: number; totalExpenses: number; networth: number }>;
}) {
  const months = history
    .slice()
    .sort((a: { month: string }, b: { month: string }) => a.month.localeCompare(b.month))
    .reverse();
  const statementMonth = statement.month;
  const lastSnapshot = months.find((h) => h.month === statementMonth);
  const prevSnapshot = months.find((h) => h.month < statementMonth);

  return (
    <article className="statement">
      <div className="statement-head">
        <span className="statement-label">Monthly net worth statement</span>
        <span className="statement-period">{monthLabel(statement.month)}</span>
      </div>
      <div className="statement-net">
        <span className="statement-net-label">Net worth</span>
        <span className="statement-net-number">{fmtMoney(statement.networth)}</span>
        {prevSnapshot && lastSnapshot && lastSnapshot.networth !== prevSnapshot.networth ? (
          <span
            className={`statement-delta ${lastSnapshot.networth >= prevSnapshot.networth ? "up" : "down"}`}
          >
            {lastSnapshot.networth >= prevSnapshot.networth ? "↑" : "↓"}{" "}
            {fmtSigned(lastSnapshot.networth - prevSnapshot.networth)}
          </span>
        ) : null}
      </div>
      <div className="statement-line">
        <span>Assets</span>
        <span>{fmtMoney(lastSnapshot ? lastSnapshot.totalAssets : statement.totalAssets)}</span>
      </div>
      <div className="statement-line">
        <span>Spent this month</span>
        <span>
          {fmtMoney(lastSnapshot ? lastSnapshot.totalExpenses : statement.spentThisMonth)}
        </span>
      </div>
    </article>
  );
}
