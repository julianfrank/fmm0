// src/App.tsx
// Family Money Manager - main application entry
//
// Screens: loading -> setup | unlock -> ready
// All financial data is encrypted (PBKDF2 + AES-GCM) and persisted in IndexedDB.

import { useState, useEffect, useCallback } from 'react'
import { storage, emptyFinancialData } from './utils/storage'
import type { FinancialData, Asset, Expense, MonthlyNetworth } from './types'

type Screen = 'loading' | 'setup' | 'unlock' | 'ready'
type Status = { kind: 'idle' | 'saved' | 'error'; message?: string }

// -------------------- helpers --------------------

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const today = () => new Date().toISOString().slice(0, 10)
const thisMonth = () => new Date().toISOString().slice(0, 7) // YYYY-MM

// -------------------- Setup screen --------------------

function SetupScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    await storage.unlock(password)
    await storage.save(emptyFinancialData())
    onDone()
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 420, margin: '3rem auto' }}>
        <h2 className="section-title">Create Your Password</h2>
        <p style={{ marginBottom: '1rem', fontSize: '.875rem' }}>
          Your data is encrypted with this password. If you lose it, the data cannot be
          recovered.
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '.75rem' }}>
            <label htmlFor="pw">Password (min 8 chars)</label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div style={{ marginBottom: '.75rem' }}>
            <label htmlFor="pw2">Confirm Password</label>
            <input
              id="pw2"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          <button className="btn-primary" type="submit">
            Create
          </button>
        </form>
      </div>
    </div>
  )
}

// -------------------- Unlock screen --------------------

function UnlockScreen({ onUnlocked }: { onUnlocked: (data: FinancialData) => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await storage.unlock(password)
      const data = await storage.load()
      if (!data) throw new Error('NO_DATA')
      onUnlocked(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg === 'WRONG_PASSWORD' ? 'Incorrect password' : 'Unable to unlock')
      storage.lock()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 420, margin: '3rem auto' }}>
        <h2 className="section-title">Unlock Your Finances</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '.75rem' }}>
            <label htmlFor="pw">Password</label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
          </div>
          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? 'Unlocking...' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  )
}

// -------------------- Ready dashboard --------------------

type AssetForm = { name: string; type: Asset['type']; value: string; note: string }
type ExpenseForm = { description: string; category: Expense['category']; amount: string; date: string }

const ASSET_TYPES: Asset['type'][] = ['land', 'building', 'vehicle', 'gold', 'cash', 'other']
const EXPENSE_CATEGORIES: Expense['category'][] = [
  'housing', 'food', 'transport', 'utilities', 'education', 'health', 'entertainment', 'other',
]

function AssetEditor({
  onSave,
  busy,
  onCancel,
}: {
  onSave: (a: Asset) => void
  busy: boolean
  onCancel: () => void
}) {
  const [form, setForm] = useState<AssetForm>({
    name: '',
    type: 'cash',
    value: '',
    note: '',
  })
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Asset name is required')
      return
    }
    const value = Number(form.value)
    if (!Number.isFinite(value) || value < 0) {
      setError('Enter a valid value')
      return
    }
    const asset: Asset = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
      name: form.name.trim(),
      type: form.type,
      value,
      note: form.note.trim(),
      createdAt: new Date().toISOString(),
    }
    onSave(asset)
    setForm({ name: '', type: 'cash', value: '', note: '' })
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline', marginBottom: '1rem' }}>
        <div className="section-title">Add Asset</div>
        <button className="btn-secondary" type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="asset-name">Name</label>
          <input
            id="asset-name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="asset-type">Type</label>
          <select
            id="asset-type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as Asset['type'] })}
          >
            {ASSET_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="asset-value">Value</label>
          <input
            id="asset-value"
            type="number"
            min="0"
            step="0.01"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            required
          />
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="asset-note">Note</label>
          <input
            id="asset-note"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </div>
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Add Asset'}
        </button>
      </form>
    </div>
  )
}

function ExpenseEditor({
  onSave,
  busy,
  onCancel,
}: {
  onSave: (e: Expense) => void
  busy: boolean
  onCancel: () => void
}) {
  const [form, setForm] = useState<ExpenseForm>({
    description: '',
    category: 'other',
    amount: '',
    date: today(),
  })
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.description.trim()) {
      setError('Description is required')
      return
    }
    const amount = Number(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid amount')
      return
    }
    const expense: Expense = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`,
      category: form.category,
      amount,
      description: form.description.trim(),
      date: form.date,
      createdAt: new Date().toISOString(),
    }
    onSave(expense)
    setForm({ description: '', category: 'other', amount: '', date: today() })
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline', marginBottom: '1rem' }}>
        <div className="section-title">Add Expense</div>
        <button className="btn-secondary" type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="expense-desc">Description</label>
          <input
            id="expense-desc"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="expense-category">Category</label>
          <select
            id="expense-category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })}
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="expense-amount">Amount</label>
          <input
            id="expense-amount"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
        </div>
        <div style={{ marginBottom: '.75rem' }}>
          <label htmlFor="expense-date">Date</label>
          <input
            id="expense-date"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
        </div>
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Add Expense'}
        </button>
      </form>
    </div>
  )
}

function MoneyDashboard({
  data,
  onDataChange,
  onLock,
}: {
  data: FinancialData
  onDataChange: (d: FinancialData) => void
  onLock: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [showAssetForm, setShowAssetForm] = useState(false)
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  const totalAssets = data.assets.reduce((s, a) => s + a.value, 0)
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0)
  const networth = totalAssets - totalExpenses

  const save = useCallback(
    async (next: FinancialData) => {
      const month = thisMonth()
      const snapshot: MonthlyNetworth = {
        month,
        totalAssets: next.assets.reduce((s, a) => s + a.value, 0),
        totalExpenses: next.expenses.reduce((s, e) => s + e.amount, 0),
        networth:
          next.assets.reduce((s, a) => s + a.value, 0) -
          next.expenses.reduce((s, e) => s + e.amount, 0),
      }
      const updated: FinancialData = {
        ...next,
        networthHistory: next.networthHistory.filter((h) => h.month !== month).concat(snapshot),
      }
      setBusy(true)
      try {
        await storage.save(updated)
        onDataChange(updated)
        setStatus({ kind: 'saved', message: 'Saved' })
        setTimeout(() => setStatus({ kind: 'idle' }), 2000)
      } catch {
        setStatus({ kind: 'error', message: 'Save failed — try again' })
      } finally {
        setBusy(false)
      }
    },
    [onDataChange]
  )

  const addAsset = useCallback(
    (a: Asset) => {
      const next: FinancialData = { ...data, assets: [...data.assets, a] }
      save(next)
      setShowAssetForm(false)
    },
    [data, save]
  )

  const addExpense = useCallback(
    (e: Expense) => {
      const next: FinancialData = { ...data, expenses: [...data.expenses, e] }
      save(next)
      setShowExpenseForm(false)
    },
    [data, save]
  )

  const deleteAsset = useCallback(
    (id: string) => {
      const next: FinancialData = {
        ...data,
        assets: data.assets.filter((a) => a.id !== id),
      }
      save(next)
    },
    [data, save]
  )

  const deleteExpense = useCallback(
    (id: string) => {
      const next: FinancialData = {
        ...data,
        expenses: data.expenses.filter((e) => e.id !== id),
      }
      save(next)
    },
    [data, save]
  )

  const handleLock = () => {
    onLock()
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem', marginBottom: '1rem' }}>
        <div>
          <h1 className="section-title" style={{ fontSize: '1.5rem' }}>
            Family Money Manager
          </h1>
          <p style={{ fontSize: '.875rem', color: 'var(--text)' }}>
            Monthly net worth statement — all data encrypted in your browser
          </p>
        </div>
        <button className="btn-danger" type="button" onClick={handleLock} disabled={busy}>
          Lock
        </button>
      </div>

      {status.kind !== 'idle' && (
        <div className={`alert alert-${status.kind}`}>{status.message}</div>
      )}

      <div className="row">
        <div className="col" style={{ flexBasis: '300px' }}>
          <div className="card">
            <div className="section-title">Monthly Net Worth</div>
            <p><strong>Net Worth:</strong> {fmt(networth)}</p>
            <p><strong>Total Assets:</strong> {fmt(totalAssets)}</p>
            <p><strong>Total Expenses:</strong> {fmt(totalExpenses)}</p>
          </div>
        </div>
        <div className="col">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem' }}>
            <div className="section-title">Assets ({data.assets.length})</div>
            <button className="btn-secondary" type="button" onClick={() => setShowAssetForm(!showAssetForm)} disabled={busy}>
              {showAssetForm ? 'Hide Form' : 'Add Asset'}
            </button>
          </div>
          {showAssetForm && <AssetEditor onSave={addAsset} busy={busy} onCancel={() => setShowAssetForm(false)} />}
          {data.assets.length === 0 ? (
            <p className="empty-state">No assets yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Type</th><th>Value</th><th></th></tr>
              </thead>
              <tbody>
                {data.assets.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name}</td>
                    <td><span className="badge">{a.type}</span></td>
                    <td>{fmt(a.value)}</td>
                    <td><button className="btn-danger" type="button" onClick={() => deleteAsset(a.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="row">
        <div className="col" style={{ flexBasis: '300px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem' }}>
            <div className="section-title">Expenses ({data.expenses.length})</div>
            <button className="btn-secondary" type="button" onClick={() => setShowExpenseForm(!showExpenseForm)} disabled={busy}>
              {showExpenseForm ? 'Hide Form' : 'Add Expense'}
            </button>
          </div>
          {showExpenseForm && <ExpenseEditor onSave={addExpense} busy={busy} onCancel={() => setShowExpenseForm(false)} />}
          {data.expenses.length === 0 ? (
            <p className="empty-state">No expenses yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Description</th><th>Category</th><th>Amount</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {data.expenses.map((e) => (
                  <tr key={e.id}>
                    <td>{e.description}</td>
                    <td><span className="badge">{e.category}</span></td>
                    <td>{fmt(e.amount)}</td>
                    <td>{e.date}</td>
                    <td><button className="btn-danger" type="button" onClick={() => deleteExpense(e.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

// -------------------- App --------------------

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading')
  const [data, setData] = useState<FinancialData | null>(null)

  useEffect(() => {
    let cancelled = false
    storage.exists().then((exists) => {
      if (!cancelled) setScreen(exists ? 'unlock' : 'setup')
    })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSetupDone = useCallback(async () => {
    const d = await storage.load()
    setData(d ?? emptyFinancialData())
    setScreen('ready')
  }, [])

  const handleUnlocked = useCallback((d: FinancialData) => {
    setData(d)
    setScreen('ready')
  }, [])

  const handleLock = useCallback(() => {
    storage.lock()
    setData(null)
    setScreen('unlock')
  }, [])

  if (screen === 'loading') {
    return <div className="container">Loading...</div>
  }
  if (screen === 'setup') {
    return <SetupScreen onDone={handleSetupDone} />
  }
  if (screen === 'unlock') {
    return <UnlockScreen onUnlocked={handleUnlocked} />
  }
  if (!data) return null
  return <MoneyDashboard data={data} onDataChange={setData} onLock={handleLock} />
}
