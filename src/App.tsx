// src/App.tsx
// Family Money Manager — app shell with auth screens and tab layout.

import { useState, useEffect, useCallback } from 'react'
import { storage } from './utils/storage'
import { recomputeHistory, currentStatement } from './utils/networth'
import { todayISO } from './utils/format'
import type { FinancialData, Asset, Expense } from './types'

import { SetupScreen, UnlockScreen } from './components/AuthScreens'
import { AssetSheet } from './components/AssetSheet'
import { ExpenseSheet } from './components/ExpenseSheet'
import { HomeTab } from './components/HomeTab'
import { AssetsTab } from './components/AssetsTab'
import { ExpensesTab } from './components/ExpensesTab'
import { CoachTab } from './components/CoachTab'
import { SettingsTab } from './components/SettingsTab'
import { Icon } from './components/Icon'

type Tab = 'home' | 'assets' | 'expenses' | 'coach' | 'settings'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'assets', label: 'Assets', icon: 'wallet' },
  { id: 'expenses', label: 'Expenses', icon: 'receipt' },
  { id: 'coach', label: 'Coach', icon: 'chat' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

export default function App() {
  const [screen, setScreen] = useState<'loading' | 'setup' | 'unlock' | 'ready'>('loading')
  const [data, setData] = useState<FinancialData | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  const [assetSheet, setAssetSheet] = useState<{ open: boolean; editing: Asset | null }>({ open: false, editing: null })
  const [expenseSheet, setExpenseSheet] = useState<{ open: boolean; editing: Expense | null }>({ open: false, editing: null })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    storage.exists().then((exists) => {
      setScreen(exists ? 'unlock' : 'setup')
    })
  }, [])

  const showToast = useCallback((message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 2400)
  }, [])

  const commit = useCallback(
    async (updater: (d: FinancialData) => FinancialData): Promise<void> => {
      if (!data) return
      const next = updater(data)
      next.networthHistory = recomputeHistory(next)
      setData(next)
      try {
        await storage.save(next)
      } catch {
        showToast('Could not save — your change is local only.')
      }
    },
    [data, showToast]
  )

  const addAsset = (a: Asset) =>
    commit((d) => ({ ...d, assets: [...d.assets, { ...a, createdAt: a.createdAt || todayISO() }] }))
  const updateAsset = (a: Asset) =>
    commit((d) => ({ ...d, assets: d.assets.map((x) => (x.id === a.id ? a : x)) }))
  const deleteAsset = (id: string) =>
    commit((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== id) }))

  const addExpense = (e: Expense) =>
    commit((d) => ({ ...d, expenses: [...d.expenses, { ...e, createdAt: e.createdAt || todayISO() }] }))
  const updateExpense = (e: Expense) =>
    commit((d) => ({ ...d, expenses: d.expenses.map((x) => (x.id === e.id ? e : x)) }))
  const deleteExpense = (id: string) =>
    commit((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== id) }))

  const openAssetSheet = (editing?: Asset) => setAssetSheet({ open: true, editing: editing ?? null })
  const openExpenseSheet = (editing?: Expense) => setExpenseSheet({ open: true, editing: editing ?? null })
  const closeAssetSheet = () => setAssetSheet({ open: false, editing: null })
  const closeExpenseSheet = () => setExpenseSheet({ open: false, editing: null })

  const handleAssetSave = (a: Asset) => {
    if (assetSheet.editing) {
      updateAsset(a)
      showToast('Asset updated.')
    } else {
      addAsset(a)
      showToast('Asset saved.')
    }
  }
  const handleExpenseSave = (e: Expense) => {
    if (expenseSheet.editing) {
      updateExpense(e)
      showToast('Expense updated.')
    } else {
      addExpense(e)
      showToast('Expense logged.')
    }
  }

  const handleLock = () => {
    storage.lock()
    setData(null)
    setScreen('unlock')
    showToast('Locked. Your vault is encrypted.')
  }

  const handleEraseAll = async () => {
    try {
      await storage.wipe()
      setData(null)
      setScreen('setup')
      showToast('All data erased.')
    } catch {
      showToast('Could not erase data — try again.')
    }
  }

  if (screen === 'loading') {
    return (
      <main className="auth-screen">
        <div className="auth-card">
          <p className="auth-lede">Loading your vault…</p>
        </div>
      </main>
    )
  }
  if (screen === 'setup') return <SetupScreen onDone={(d) => { setData(d); setScreen('ready') }} />
  if (screen === 'unlock') return <UnlockScreen onUnlocked={(d) => { setData(d); setScreen('ready') }} />
  if (!data) return null

  const statement = currentStatement(data)
  const history = data.networthHistory

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">$$</span>
          <div>
            <h1 className="brand-name">Family Money Manager</h1>
            <p className="brand-sub">Monthly net worth statement</p>
          </div>
        </div>
        <nav className="nav" aria-label="Main">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={t.id === tab ? 'nav-item active' : 'nav-item'}
              onClick={() => setTab(t.id)}
            >
              <Icon name={t.icon as never} size={20} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <main className="app-content">
        {tab === 'home' && (
          <HomeTab
            data={data}
            statement={statement}
            history={history}
            onAddAsset={() => openAssetSheet()}
            onAddExpense={() => openExpenseSheet()}
            onTab={(t) => setTab(t as Tab)}
          />
        )}
        {tab === 'assets' && (
          <AssetsTab
            data={data}
            onAdd={() => openAssetSheet()}
            onEdit={(asset) => openAssetSheet(asset)}
            onDelete={deleteAsset}
          />
        )}
        {tab === 'expenses' && (
          <ExpensesTab
            data={data}
            onAdd={() => openExpenseSheet()}
            onEdit={(expense) => openExpenseSheet(expense)}
            onDelete={deleteExpense}
          />
        )}
        {tab === 'coach' && <CoachTab orKey={data.orKey ?? null} notify={showToast} />}
        {tab === 'settings' && (
          <SettingsTab
            profile={data.profile ?? { name: '' }}
            orKey={data.orKey ?? null}
            onRename={(name) => commit((d) => ({ ...d, profile: { name } }))}
            onSetOrKey={(key) => commit((d) => ({ ...d, orKey: key }))}
            onChangePassword={async (oldPw, newPw) => {
              try {
                await storage.changePassword(oldPw, newPw)
                showToast('Password changed. Data re-encrypted.')
              } catch (err) {
                const msg = err instanceof Error ? err.message : String(err)
                throw new Error(msg === 'WRONG_PASSWORD' ? 'Current password is wrong.' : 'Password change failed.')
              }
            }}
            onLock={handleLock}
            onEraseAll={handleEraseAll}
          />
        )}
      </main>
      {assetSheet.open && (
        <AssetSheet open={assetSheet.open} initial={assetSheet.editing} onClose={closeAssetSheet} onSave={handleAssetSave} />
      )}
      {expenseSheet.open && (
        <ExpenseSheet open={expenseSheet.open} initial={expenseSheet.editing} onClose={closeExpenseSheet} onSave={handleExpenseSave} />
      )}
      {toast && <p className="toast" role="status">{toast}</p>}
    </div>
  )
}