// src/components/AuthScreens.tsx
// Setup (create password) and Unlock (enter password) screens.
import { useState } from "react";
import type { AppController } from "../../../core/controller";
import { Icon } from "../Icon";
import { ImportCard } from "../settings/ImportCard";

const WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "12345678",
  "123456789",
  "qwertyuiop",
  "letmein1",
  "iloveyou",
]);

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (WEAK_PASSWORDS.has(pw.toLowerCase())) return "That password is too easy to guess.";
  if (/^(.)\1+$/.test(pw)) return "Use more than one repeated character.";
  return null;
}

export function SetupScreen({
  session,
  promptApiReady = false,
}: {
  session: AppController["session"];
  promptApiReady?: boolean;
}) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await session.setup(password, name);
    } catch {
      setError("Could not create your vault. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const strength =
    password.length === 0
      ? 0
      : passwordProblem(password) === null
        ? password.length >= 12
          ? 3
          : 2
        : 1;

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <div className="auth-mark">
          <Icon name="wallet" size={22} />
        </div>
        <h1>Family Money Manager</h1>
        <p className="auth-lede">
          Your money, kept private on this device. Pick a password to lock your vault - it is never
          stored anywhere.
        </p>
        {promptApiReady && (
          <p className="prompt-api-ready" role="status">
            🤖 On-device AI ready
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="form">
          <div className="field">
            <label htmlFor="setup-name">Your name</label>
            <input
              id="setup-name"
              type="text"
              autoComplete="given-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should Coach Kanaku call you?"
            />
          </div>
          <div className="field">
            <label htmlFor="setup-password">Password</label>
            <div className="input-row">
              <input
                id="setup-password"
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPw ? "Hide password" : "Show password"}
                onClick={() => setShowPw((v) => !v)}
              >
                <Icon name={showPw ? "eye-off" : "eye"} size={20} />
              </button>
            </div>
            <div className="strength" data-level={strength} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p className="hint">
              {strength === 0 && "At least 8 characters. A few random words works well."}
              {strength === 1 && "Weak — add length or make it less obvious."}
              {strength === 2 && "Good. A longer phrase makes it stronger."}
              {strength === 3 && "Strong password."}
            </p>
          </div>
          <div className="field">
            <label htmlFor="setup-confirm">Confirm password</label>
            <input
              id="setup-confirm"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? "Creating your vault…" : "Create my vault"}
          </button>
        </form>
        <p className="auth-note">
          If you forget this password, your data cannot be recovered. That is the trade for keeping
          it private.
        </p>

        <div className="auth-divider" aria-hidden="true">
          <span>or</span>
        </div>

        {!showImport ? (
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={() => setShowImport(true)}
          >
            Import an existing backup
          </button>
        ) : (
          <div className="auth-import">
            <ImportCard
              title="Import an existing backup"
              description="Restore a Family Money Manager JSON export on this device. Enter the password from that backup — it will become this vault's password."
              confirmMessage={(fileName) => `Import "${fileName}" into a new vault on this device?`}
              buttonLabel="Choose backup file"
              busyLabel="Importing backup..."
              passwordLabel="Backup password"
              passwordPlaceholder="Password used for this backup"
              onImportData={(raw, pw) => session.setupFromImport(raw, pw)}
            />
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => setShowImport(false)}
            >
              Back to new vault setup
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export function UnlockScreen({
  session,
  promptApiReady = false,
}: {
  session: AppController["session"];
  promptApiReady?: boolean;
}) {
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await session.unlock(password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(
        msg === "WRONG_PASSWORD"
          ? "Wrong password. Try again."
          : msg === "NO_DATA"
            ? "No vault found. Set one up first."
            : "Unable to unlock.",
      );
      setPassword("");
    } finally {
      setBusy(false);
    }
  };

  const handleStartFresh = async () => {
    const ok = window.confirm(
      "Start a new session on this device? This will erase the current vault data stored here. This cannot be undone.",
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    try {
      await session.handleEraseAll();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <div className="auth-mark">
          <Icon name="lock" size={22} />
        </div>
        <h1>Welcome back</h1>
        <p className="auth-lede">Enter your password to unlock your money on this device.</p>
        {promptApiReady && (
          <p className="prompt-api-ready" role="status">
            🤖 On-device AI ready
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="form">
          <div className="field">
            <label htmlFor="unlock-password">Password</label>
            <div className="input-row">
              <input
                id="unlock-password"
                type={showPw ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPw ? "Hide password" : "Show password"}
                onClick={() => setShowPw((v) => !v)}
              >
                <Icon name={showPw ? "eye-off" : "eye"} size={20} />
              </button>
            </div>
          </div>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? "Unlocking…" : "Unlock"}
          </button>
        </form>

        <div className="auth-divider" aria-hidden="true">
          <span>or</span>
        </div>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowImport((v) => !v)}
            disabled={busy}
          >
            {showImport ? "Hide JSON import" : "Use a different FMM JSON file"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleStartFresh}
            disabled={busy}
          >
            Start new session
          </button>
        </div>
        {showImport && (
          <div style={{ marginTop: "1rem" }}>
            <ImportCard
              title="Start from a FMM JSON file"
              description="Import a Family Money Manager backup as a new session on this device. This replaces the current local vault. Use the password that was used to create that export."
              confirmMessage={(fileName) =>
                `Replace the current local vault with "${fileName}"? This erases the data currently on this device and starts a new session from the file.`
              }
              buttonLabel="Choose JSON file"
              busyLabel="Importing..."
              passwordLabel="Export password"
              passwordPlaceholder="Password used for this export"
              onImportData={async (raw, pw) => {
                await session.setupFromImport(raw, pw);
              }}
            />
          </div>
        )}
      </div>
    </main>
  );
}
