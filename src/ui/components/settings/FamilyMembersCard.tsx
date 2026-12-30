// src/components/settings/FamilyMembersCard.tsx
import { useState } from "react";
import type { FinancialData } from "../../../core/types";

export function FamilyMembersCard({
  data,
  onRenameMember,
  onMergeMembers,
}: {
  data: FinancialData;
  onRenameMember: (memberId: string, friendlyName: string) => Promise<void>;
  onMergeMembers: (sourceId: string, targetId: string, friendlyName?: string) => Promise<void>;
}) {
  const members = data.members || [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const startEdit = (id: string, name: string) => {
    setEditingId(id);
    setNameDraft(name);
    setStatus(null);
  };

  const saveName = async () => {
    if (!editingId || !nameDraft.trim()) return;
    setBusy(true);
    try {
      await onRenameMember(editingId, nameDraft.trim());
      setStatus("Name updated.");
      setEditingId(null);
    } catch {
      setStatus("Could not update name.");
    } finally {
      setBusy(false);
    }
  };

  const doMerge = async () => {
    if (!mergeSource || !mergeTarget || mergeSource === mergeTarget) {
      setStatus("Pick two different members to merge.");
      return;
    }
    const target = members.find((m) => m.id === mergeTarget);
    const source = members.find((m) => m.id === mergeSource);
    const ok = window.confirm(
      `Merge "${source?.name ?? "source"}" into "${target?.name ?? "target"}"? All tagged entries/imports will be retagged to the target and the old name kept as an alias.`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      await onMergeMembers(mergeSource, mergeTarget, target?.name);
      setStatus(`Merged into ${target?.name ?? "target"}.`);
      setMergeSource("");
      setMergeTarget("");
    } catch {
      setStatus("Could not merge members.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card">
      <h3>Family members</h3>
      <p className="hint">
        Members are discovered automatically from manual entries and imported statements. You can
        rename a friendly name or merge duplicates (different spellings) so all entries point to the
        same person.
      </p>

      {members.length === 0 ? (
        <p className="hint">
          No members discovered yet. Add a member name on a manual entry or import a statement.
        </p>
      ) : (
        <div className="list">
          {members.map((m) => (
            <div key={m.id} className="list-item" style={{ alignItems: "flex-start" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {editingId === m.id ? (
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`member-name-${m.id}`}>Friendly name</label>
                    <input
                      id={`member-name-${m.id}`}
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                    />
                  </div>
                ) : (
                  <>
                    <div style={{ fontWeight: 600 }}>{m.name}</div>
                    <div className="hint" style={{ marginTop: "0.125rem" }}>
                      {m.aliases?.length ? `Aliases: ${m.aliases.join(", ")}` : "No aliases"}
                    </div>
                  </>
                )}
              </div>
              <div className="btn-row" style={{ margin: 0 }}>
                {editingId === m.id ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={saveName}
                      disabled={busy}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setEditingId(null)}
                      disabled={busy}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => startEdit(m.id, m.name)}
                  >
                    Edit name
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {members.length >= 2 && (
        <div style={{ marginTop: "1rem" }}>
          <h4 style={{ marginBottom: "0.5rem" }}>Merge duplicates</h4>
          <div className="field">
            <label htmlFor="merge-source">Merge this member (duplicate)</label>
            <select
              id="merge-source"
              value={mergeSource}
              onChange={(e) => setMergeSource(e.target.value)}
            >
              <option value="">Select member…</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="merge-target">Into this member (keep)</label>
            <select
              id="merge-target"
              value={mergeTarget}
              onChange={(e) => setMergeTarget(e.target.value)}
            >
              <option value="">Select member…</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={doMerge}
              disabled={busy || !mergeSource || !mergeTarget}
            >
              Merge members
            </button>
          </div>
        </div>
      )}

      {status && <p className="form-msg info">{status}</p>}
    </section>
  );
}
