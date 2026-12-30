import { useState } from "react";
import type { StatusMessage } from "./types";

export function PasswordCard({
  onChangePassword,
}: {
  onChangePassword: (oldPw: string, newPw: string) => Promise<void>;
}) {
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<StatusMessage | null>(null);

  const handlePwChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ kind: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ kind: "err", text: "New passwords do not match." });
      return;
    }
    try {
      await onChangePassword(oldPw, newPw);
      setPwMsg({ kind: "ok", text: "Password changed. All data was re-encrypted." });
      setOldPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      setPwMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Password change failed.",
      });
    }
  };

  return (
    <section className="card">
      <h3>Change password</h3>
      <p className="hint">Changing your password re-encrypts all stored data with the new key.</p>
      <form onSubmit={handlePwChange} className="form">
        <div className="field">
          <label htmlFor="old-pw">Current password</label>
          <input
            id="old-pw"
            type="password"
            value={oldPw}
            onChange={(e) => setOldPw(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        <div className="field">
          <label htmlFor="new-pw">New password</label>
          <input
            id="new-pw"
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>
        <div className="field">
          <label htmlFor="confirm-pw">Confirm new password</label>
          <input
            id="confirm-pw"
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>
        <button className="btn btn-primary" type="submit">
          Change password
        </button>
      </form>
      {pwMsg && <p className={`form-msg ${pwMsg.kind}`}>{pwMsg.text}</p>}
    </section>
  );
}
