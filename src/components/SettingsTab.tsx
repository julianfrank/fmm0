// src/components/SettingsTab.tsx
import { useState } from 'react'
import type { Profile } from '../types'
import { Icon } from './Icon'

export function SettingsTab({
  profile,
  orKey,
  onRename,
  onSetOrKey,
  onChangePassword,
  onLock,
  onEraseAll,
}: {
  profile: Profile
  orKey: string | null
  onRename: (name: string) => void
  onSetOrKey: (key: string | null) => void
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>
  onLock: () => void
  onEraseAll: () => void
}) {
  const [name, setName] = useState(profile.name)
  const [nameMsg, setNameMsg] = useState<string | null>(null)
  const [key, setKey] = useState('')
  const [keyMsg, setKeyMsg] = useState<string | null>(null)
  const [showKey, setShowKey] = useState(false)
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [eraseArmed, setEraseArmed] = useState(false)

  const handleNameSave = () => {
    if (!name.trim()) {
      setNameMsg('Name cannot be empty.')
      return
    }
    onRename(name.trim())
    setNameMsg('Name updated.')
  }

  const handleKeySave = () => {
    const trimmed = key.trim()
    if (trimmed) {
      onSetOrKey(trimmed)
      setKey('')
      setKeyMsg('OpenRouter key saved.')
    } else {
      setNameMsg(null)
      setKeyMsg(null)
    }
  }

  const handleKeyClear = () => {
    onSetOrKey(null)
    setKey('')
    setKeyMsg('OpenRouter key removed.')
  }

  const handlePwChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPw.length < 8) {
      setPwMsg({ kind: 'err', text: 'New password must be at least 8 characters.' })
      return
    }
    if (newPw !== confirmPw) {
      setPwMsg({ kind: 'err', text: 'New passwords do not match.' })
      return
    }
    try {
      await onChangePassword(oldPw, newPw)
      setPwMsg({ kind: 'ok', text: 'Password changed. All data was re-encrypted.' })
      setOldPw('')
      setNewPw('')
      setConfirmPw('')
    } catch (err) {
      setPwMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Password change failed.' })
    }
  }

  return (
    <div className="page settings">
      <div className="section-head">
        <div>
          <h2>Settings</h2>
          <p>Your name, your key, your vault.</p>
        </div>
      </div>

      {/* Profile */}
      <section className="card">
        <h3>Profile</h3>
        <div className="field">
          <label htmlFor="profile-name">Your name</label>
          <input id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={handleNameSave}>Save name</button>
        {nameMsg && <p className="form-msg">{nameMsg}</p>}
      </section>

      {/* Penny AI key */}
      <section className="card">
        <h3>Penny AI</h3>
        <p className="hint">
          Add an OpenRouter key to let Penny answer any question with AI. The key is
          encrypted with your password and never leaves your browser.
        </p>
        {orKey && (
          <p className="form-msg ok">
            <Icon name="check" size={14} /> An OpenRouter key is connected.
          </p>
        )}
        <div className="field">
          <label htmlFor="or-key">OpenRouter API key</label>
          <div className="input-row">
            <input
              id="or-key"
              type={showKey ? 'text' : 'password'}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder={orKey ? 'Enter a new key to replace' : 'sk-or-…'}
              autoComplete="off"
            />
            <button type="button" className="icon-btn" aria-label="Toggle key visibility" onClick={() => setShowKey((v) => !v)}>
              <Icon name={showKey ? 'eye-off' : 'eye'} size={18} />
            </button>
          </div>
        </div>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={handleKeySave} disabled={!key.trim()}>Save key</button>
          {orKey && (
            <button className="btn btn-ghost" onClick={handleKeyClear}>Remove key</button>
          )}
        </div>
        {keyMsg && <p className="form-msg">{keyMsg}</p>}
      </section>

      {/* PDF Statement Import */}
      <section className="card">
        <h3>Import PDF Statement</h3>
        {orKey ? (
          <>
            <p className="hint">
              Upload a bank, credit card, or investment statement PDF to import transactions.
              The AI will extract dates, descriptions, amounts and categories. Duplicate
              transactions are automatically skipped.
            </p>
            <div className="field">
              <button id="pdf-import-btn" className="btn btn-primary">
                <Icon name="upload" size={16} /> Select PDF File
              </button>
            </div>
            <p id="pdf-status" className="hint" style={{ margin: '0.5rem 0 0', fontSize: '0.75rem' }}>
              Click the button above to choose a PDF file and enter its password.
            </p>
          </>
        ) : (
          <p className="hint">
            <Icon name="info" size={14} /> Connect an OpenRouter AI key in the
            Penny AI section to enable PDF statement import.
          </p>
        )}
      </section>

      {/* Change password */}
      <section className="card">
        <h3>Change password</h3>
        <p className="hint">Changing your password re-encrypts all stored data with the new key.</p>
        <form onSubmit={handlePwChange} className="form">
          <div className="field">
            <label htmlFor="old-pw">Current password</label>
            <input id="old-pw" type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} required autoComplete="current-password" />
          </div>
          <div className="field">
            <label htmlFor="new-pw">New password</label>
            <input id="new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required autoComplete="new-password" />
          </div>
          <div className="field">
            <label htmlFor="confirm-pw">Confirm new password</label>
            <input id="confirm-pw" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required autoComplete="new-password" />
          </div>
          <button className="btn btn-primary" type="submit">Change password</button>
        </form>
        {pwMsg && <p className={`form-msg ${pwMsg.kind}`}>{pwMsg.text}</p>}
      </section>

      {/* Session */}
      <section className="card">
        <h3>Session</h3>
        <p className="hint">Lock hides your money until you unlock with your password.</p>
        <div className="btn-row">
          <button className="btn btn-secondary" onClick={onLock}>
            <Icon name="lock" size={16} /> Lock now
          </button>
        </div>
        <h3>Danger zone</h3>
        <p className="hint">Erase everything deletes your vault, your OpenRouter key and your session. It cannot be undone.</p>
        {eraseArmed ? (
          <div className="btn-row">
            <button className="btn btn-danger" onClick={onEraseAll}>Yes, erase everything</button>
            <button className="btn btn-ghost" onClick={() => setEraseArmed(false)}>Cancel</button>
          </div>
        ) : (
          <button className="btn btn-danger" onClick={() => setEraseArmed(true)}>
            <Icon name="trash" size={16} /> Erase all data
          </button>
        )}
      </section>
    </div>
  )
}