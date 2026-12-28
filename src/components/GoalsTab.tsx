// src/components/GoalsTab.tsx
// Goals tab: savings goal planner with target amount, saved so far, target date,
// monthly saving needed, cumulative progress, and month reached.
// Month reached gets prominent formatting (bold + fill) — it's the number users
// most want to see. Milestone badges at 25/50/75/100%.
import { useState } from "react";
import { Icon } from "./Icon";
import type { FinancialData, Goal } from "../types";
import { fmtMoney, monthLabel, thisMonth } from "../utils/format";

interface GoalProgress {
  goal: Goal;
  progress: number; // 0 to 1
  monthlySavingNeeded: number;
  monthsRemaining: number;
  monthReached: string; // YYYY-MM
  reached: boolean;
  milestone: "none" | "quarter" | "half" | "three-quarter" | "done";
}

const PRIORITY_LABELS: Record<string, string> = {
  high: "High priority",
  medium: "Medium",
  low: "Low priority",
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "#b91c1c",
  medium: "#d97706",
  low: "#6b6375",
};

export function GoalsTab({ data, onAddGoal }: { data: FinancialData; onAddGoal: () => void }) {
  const [goals, setGoals] = useState<Goal[]>(
    data.goals.length > 0 ? [...data.goals] : defaultGoals(),
  );
  const [month, setMonth] = useState<string>(thisMonth());

  const currentMonth = month;
  const [y, m] = currentMonth.split("-").map(Number);
  const currentDate = new Date(y, m - 1, 1);

  // Compute progress for each goal
  const progressList: GoalProgress[] = goals.map((g) => {
    const targetDate = new Date(g.targetDate + "-01");
    const totalMonths =
      (targetDate.getFullYear() - currentDate.getFullYear()) * 12 +
      (targetDate.getMonth() - currentDate.getMonth());
    const monthsRemaining = Math.max(totalMonths, 0);
    const remaining = Math.max(g.targetAmount - g.savedSoFar, 0);
    const monthlySavingNeeded = monthsRemaining > 0 ? remaining / monthsRemaining : 0;
    const reached = g.savedSoFar >= g.targetAmount;
    const progress = reached ? 1 : Math.min(g.savedSoFar / g.targetAmount, 1);
    const monthReached = reached
      ? currentMonth
      : addMonths(currentMonth, Math.ceil(remaining / monthlySavingNeeded) || 0);

    let milestone: GoalProgress["milestone"] = "none";
    if (reached) milestone = "done";
    else if (progress >= 0.75) milestone = "three-quarter";
    else if (progress >= 0.5) milestone = "half";
    else if (progress >= 0.25) milestone = "quarter";

    return {
      goal: g,
      progress,
      monthlySavingNeeded,
      monthsRemaining,
      monthReached,
      reached,
      milestone,
    };
  });

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved = goals.reduce((s, g) => s + g.savedSoFar, 0);
  const overallProgress = totalTarget > 0 ? totalSaved / totalTarget : 0;

  const handleSaveChange = (id: string, value: string) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, savedSoFar: parsed } : g)));
  };

  const handleDeleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleAddGoal = () => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const newGoal: Goal = {
      id,
      name: "New goal",
      targetAmount: 0,
      savedSoFar: 0,
      targetDate: currentMonth,
      category: "other",
      priority: "medium",
    };
    setGoals((prev) => [...prev, newGoal]);
    onAddGoal();
  };

  const milestoneLabel = (m: GoalProgress["milestone"]): string => {
    switch (m) {
      case "quarter":
        return "25%";
      case "half":
        return "50%";
      case "three-quarter":
        return "75%";
      case "done":
        return "Goal reached! 🎉";
      default:
        return "";
    }
  };

  const milestoneColor = (m: GoalProgress["milestone"]): string => {
    switch (m) {
      case "done":
        return "#15803d";
      case "three-quarter":
        return "#d97706";
      case "half":
        return "#d97706";
      case "quarter":
        return "#a3e467";
      default:
        return "var(--muted)";
    }
  };

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Goals</h2>
          <p>
            Set savings goals and watch your progress. Month reached is projected from your current
            saving rate.
          </p>
        </div>
        <button className="btn btn-primary btn-block" onClick={handleAddGoal}>
          <Icon name="plus" size={16} /> Add goal
        </button>
      </div>

      {/* Month selector (time travel) */}
      <div className="field" style={{ marginBottom: "1rem" }}>
        <label>Month</label>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} required />
        <p className="hint">
          Travel to any month. Past months show actuals; future months show projections based on
          your current saving rate.
        </p>
      </div>

      {/* Overall progress */}
      <section className="card" style={{ marginBottom: "1rem" }}>
        <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1rem" }}>Overall progress</h3>
        <div
          style={{
            background: "var(--border)",
            borderRadius: "8px",
            height: "24px",
            overflow: "hidden",
            marginBottom: "0.5rem",
          }}
        >
          <div
            style={{
              background: "var(--accent)",
              width: `${Math.min(overallProgress * 100, 100)}%`,
              height: "100%",
              transition: "width 0.5s ease",
            }}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.875rem",
            color: "var(--muted)",
          }}
        >
          <span>
            {fmtMoney(totalSaved)} saved of {fmtMoney(totalTarget)} target
          </span>
          <span>{(overallProgress * 100).toFixed(0)}% to goal</span>
        </div>
      </section>

      {/* Goals list */}
      <section className="card">
        {goals.length === 0 ? (
          <div className="empty">
            No goals yet. Tap “Add goal” to start saving for something you want.
          </div>
        ) : (
          <>
            {progressList.map((p) => {
              const g = p.goal;
              const pct = Math.round(p.progress * 100);
              const isOnTrack =
                p.monthlySavingNeeded > 0 &&
                p.monthsRemaining > 0 &&
                g.savedSoFar + p.monthlySavingNeeded * p.monthsRemaining >= g.targetAmount;

              return (
                <div key={g.id} className="list-item card-row" style={{ gap: "0.5rem" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        gap: "0.5rem",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: "0.9375rem",
                          color: g.priority === "high" ? PRIORITY_COLORS.high : "var(--ink)",
                        }}
                      >
                        {g.name}
                      </span>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          padding: "0.125rem 0.5rem",
                          borderRadius: "12px",
                          background: "rgba(0,0,0,0.05)",
                          color: PRIORITY_COLORS[g.priority],
                        }}
                      >
                        {PRIORITY_LABELS[g.priority]}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.8125rem",
                        color: "var(--muted)",
                        marginTop: "0.25rem",
                      }}
                    >
                      <span>Target: {monthLabel(g.targetDate)}</span>
                      <span>{p.reached ? "Reached!" : `${p.monthsRemaining} months left`}</span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.5rem",
                      minWidth: "140px",
                    }}
                  >
                    <div
                      style={{
                        background: "var(--border)",
                        borderRadius: "8px",
                        height: "20px",
                        overflow: "hidden",
                        width: "100%",
                      }}
                    >
                      <div
                        style={{
                          background: p.reached
                            ? "#15803d"
                            : p.progress >= 0.75
                              ? "#a3e467"
                              : "var(--accent)",
                          width: `${Math.min(pct, 100)}%`,
                          height: "100%",
                          transition: "width 0.5s ease",
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.8125rem",
                        marginTop: "0.125rem",
                      }}
                    >
                      <span>
                        {fmtMoney(g.savedSoFar)} / {fmtMoney(g.targetAmount)}
                      </span>
                      <span
                        style={{ fontWeight: 600, color: p.reached ? "#15803d" : "var(--ink)" }}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.25rem",
                      minWidth: "150px",
                      alignItems: "flex-end",
                    }}
                  >
                    <div style={{ fontSize: "0.8125rem", color: "var(--muted)" }}>Save / month</div>
                    <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--ink)" }}>
                      {fmtMoney(p.monthlySavingNeeded)}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: isOnTrack ? "#15803d" : "#b91c1c" }}>
                      {isOnTrack ? "On track" : "Needs more"}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.25rem",
                      minWidth: "150px",
                      alignItems: "flex-end",
                    }}
                  >
                    <div style={{ fontSize: "0.8125rem", color: "var(--muted)" }}>
                      Month reached
                    </div>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: "1.125rem",
                        color: p.reached ? "#15803d" : "var(--ink)",
                        background: p.reached ? "rgba(21, 128, 61, 0.15)" : "transparent",
                        padding: "0.25rem 0.5rem",
                        borderRadius: "6px",
                        display: "inline-block",
                      }}
                    >
                      {monthLabel(p.monthReached)}
                    </div>
                    <div
                      style={{
                        fontSize: "0.7rem",
                        padding: "0.125rem 0.5rem",
                        borderRadius: "12px",
                        background: "rgba(0,0,0,0.05)",
                        color: milestoneColor(p.milestone),
                      }}
                    >
                      {milestoneLabel(p.milestone)}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.25rem",
                      alignItems: "flex-end",
                    }}
                  >
                    <label
                      style={{
                        fontSize: "0.8125rem",
                        color: "var(--muted)",
                        marginBottom: "0.125rem",
                      }}
                    >
                      Saved so far
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={g.savedSoFar}
                      onChange={(e) => handleSaveChange(g.id, e.target.value)}
                      style={{
                        width: "100%",
                        textAlign: "right",
                        border: "1px solid var(--border)",
                        borderRadius: "6px",
                        padding: "0.25rem 0.5rem",
                        fontSize: "0.875rem",
                      }}
                    />
                  </div>

                  <button
                    className="icon-btn"
                    onClick={() => handleDeleteGoal(g.id)}
                    aria-label="Delete goal"
                    style={{ padding: "0.25rem" }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              );
            })}
          </>
        )}
      </section>

      <div className="btn-row" style={{ marginTop: "0.75rem" }}>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setGoals(defaultGoals());
          }}
        >
          Reset to examples
        </button>
      </div>
    </div>
  );
}

function defaultGoals(): Goal[] {
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const nextYear = `${now.getFullYear() + 1}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return [
    {
      id: "g1",
      name: "New phone",
      targetAmount: 60000,
      savedSoFar: 15000,
      targetDate: nextYear,
      category: "electronics",
      priority: "high",
    },
    {
      id: "g2",
      name: "Gaming console",
      targetAmount: 45000,
      savedSoFar: 5000,
      targetDate: nextYear,
      category: "entertainment",
      priority: "medium",
    },
    {
      id: "g3",
      name: "Emergency fund",
      targetAmount: 30000,
      savedSoFar: 30000,
      targetDate: thisMonth,
      category: "savings",
      priority: "high",
    },
  ];
}

function addMonths(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const date = new Date(y, m - 1 + n, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
