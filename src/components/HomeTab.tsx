// src/components/HomeTab.tsx
// Home screen: monthly net worth statement, quick adds, recent activity, history.
import type { FinancialData } from '../types'
import { monthLabel, dateLabel, fmtMoney, fmtSigned } from '../utils/format'
import { ASSET_TYPE_META, CATEGORY_META, Icon } from './Icon'

export function HomeTab({
  data,
  statement,
  history,
  onAddAsset,
  onAddExpense,
  onTab,
}: {
  data: FinancialData
  statement: { month: string; totalAssets: number; spentThisMonth: number; networth: number }
  history: Array<{ month: string; totalAssets: number; totalExpenses: number; networth: number }>
  onAddAsset: () => void
  onAddExpense: () => void
  onTab: (tab: string) => void
}) {
  const months = history.slice().sort().reverse()

  // Recent activity: assets (createdAt) and expenses (date), newest first.
  const recent = [
    ...data.assets.map((a) => ({ when: a.createdAt, title: a.name, amount: a.value, kind: 'asset' as const })),
    ...data.expenses.map((e) => ({ when: e.date, title: e.description, amount: -e.amount, kind: 'expense' as const })),
  ]
    .sort((x, y) => (y.when > x.when ? 1 : y.when < x.when ? -1 : 0))
    .slice(0, 5)

  const statementMonth = statement.month
  const lastSnapshot = months.find((h) => h.month === statementMonth)
  const prevSnapshot = months.find((h) => h.month < statementMonth)

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Your statement</h2>
          <p>One page for the month, plus the numbers behind it.</p>
        </div>
      </div>

      {/* Statement card */}
      <article className="statement">
        <div className="statement-head">
          <span className="statement-label">Monthly net worth statement</span>
          <span className="statement-period">{monthLabel(statement.month)}</span>
        </div>
        <div className="statement-net">
          <span className="statement-net-label">Net worth</span>
          <span className="statement-net-number">{fmtMoney(statement.networth)}</span>
          {prevSnapshot && lastSnapshot && lastSnapshot.networth !== prevSnapshot.networth ? (
            <span className={`statement-delta ${lastSnapshot.networth >= prevSnapshot.networth ? 'up' : 'down'}`}>
              {lastSnapshot.networth >= prevSnapshot.networth ? '▲' : '▼'}{' '}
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
          <span>{fmtMoney(lastSnapshot ? lastSnapshot.totalExpenses : statement.spentThisMonth)}</span>
        </div>
      </article>

      {/* Quick adds */}
      <div className="quick-row">
        <button className="btn btn-primary btn-expand" onClick={onAddAsset}>
          <Icon name="wallet" size={18} />
          Add asset
        </button>
        <button className="btn btn-primary btn-expand" onClick={onAddExpense}>
          <Icon name="receipt" size={18} />
          Log expense
        </button>
      </div>

      {/* Recent activity */}
      <div className="section-head">
        <div><h3>Recent activity</h3></div>
        <button className="btn btn-ghost" onClick={() => onTab('expenses')}>View all</button>
      </div>
      <div className="list">
        {recent.length === 0 ? (
          <div className="empty">No activity yet. Add an asset or log an expense to get started.</div>
        ) : (
          recent.map((r) => (
            <div key={r.when + r.title} className="list-item">
              <div className="list-main">
                <span className="list-icon">{r.kind === 'asset' ? ASSET_TYPE_META[data.assets.find((a) => a.name === r.title)?.type ?? 'cash'].icon : CATEGORY_META[data.expenses.find((e) => e.description === r.title)?.category ?? 'other'].icon}</span>
                <span className="list-title">{r.title}</span>
                <span className="list-meta">{dateLabel(r.when)}</span>
              </div>
              <span className={`list-amount ${r.kind === 'asset' ? '' : 'negative'}`}>
                {fmtSigned(r.amount)}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Monthly history */}
      <div className="section-head">
        <div><h3>Monthly history</h3></div>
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
    </div>
  )
}