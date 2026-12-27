import { useState } from "react";
import { Icon } from "../Icon";

export function SessionCard({
  onLock,
  onEraseAll,
}: {
  onLock: () => void;
  onEraseAll: () => void;
}) {
  const [eraseArmed, setEraseArmed] = useState(false);

  return (
    <section className="card">
      <h3>Session</h3>
      <p className="hint">Lock hides your money until you unlock with your password.</p>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={onLock}>
          <Icon name="lock" size={16} /> Lock now
        </button>
      </div>
      <h3>Danger zone</h3>
      <p className="hint">
        Erase everything deletes your vault, your OpenRouter key and your session. It cannot be
        undone.
      </p>
      {eraseArmed ? (
        <div className="btn-row">
          <button className="btn btn-danger" onClick={onEraseAll}>
            Yes, erase everything
          </button>
          <button className="btn btn-ghost" onClick={() => setEraseArmed(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button className="btn btn-danger" onClick={() => setEraseArmed(true)}>
          <Icon name="trash" size={16} /> Erase all data
        </button>
      )}
    </section>
  );
}
