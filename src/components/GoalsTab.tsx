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

const PRIORITY_CLASSES: Record<string, string> = {
  high: "goal-priority--high",
  medium: "goal-priority--medium",
  low: "goal-priority--low",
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

  const progressBarColor = (p: GoalProgress): string => {
    if (p.reached) return "#15803d";
    if (p.progress >= 0.75) return "#a3e467";
    return "var(--accent)";
  };

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h2>Goals</h2>
          <p>Set a target, save a little each month, and watch the finish line get closer.</p>
        </div>
        <button className="btn btn-primary btn-block" onClick={handleAddGoal}>
          <Icon name="plus" size={16} /> Add goal
        </button>
      </div>

      <div className="budget-controls card">
        <label className="budget-month-label" htmlFor="goals-month">
          Month
          <input
            id="goals-month"
            className="budget-month-input"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            required
          />
        </label>
        <p className="time-travel-cue">
          Travel to any month. Future months project when you’ll reach each goal at your current
          pace.
        </p>
      </div>

      <section className="card goal-overall-card">
        <div className="goal-overall-top">
          <h3 className="goal-overall-heading">Overall progress</h3>
          <span className="goal-overall-pct">{(overallProgress * 100).toFixed(0)}%</span>
        </div>
        <div className="goal-progress-track">
          <div
            className="goal-progress-bar goal-progress-bar--accent"
            style={{ width: `${Math.min(overallProgress * 100, 100)}%` }}
          />
        </div>
        <div className="goal-overall-amounts">
          <span>{fmtMoney(totalSaved)} saved</span>
          <span>{fmtMoney(totalTarget)} target</span>
        </div>
      </section>

      <section className="goals-list">
        {goals.length === 0 ? (
          <div className="card">
            <div className="empty">
              No goals yet. Tap “Add goal” to start saving for something you want.
            </div>
          </div>
        ) : (
          progressList.map((p) => {
            const g = p.goal;
            const pct = Math.round(p.progress * 100);
            const isOnTrack =
              p.monthlySavingNeeded > 0 &&
              p.monthsRemaining > 0 &&
              g.savedSoFar + p.monthlySavingNeeded * p.monthsRemaining >= g.targetAmount;

            return (
              <article key={g.id} className="card goal-card">
                <div className="goal-card-top">
                  <div className="goal-info">
                    <div className="goal-header">
                      <span
                        className={`goal-name ${g.priority === "high" ? "goal-name--high" : ""}`}
                      >
                        {g.name}
                      </span>
                      <span className={`goal-priority ${PRIORITY_CLASSES[g.priority]}`}>
                        {PRIORITY_LABELS[g.priority]}
                      </span>
                    </div>
                    <div className="goal-meta">
                      <span>Target: {monthLabel(g.targetDate)}</span>
                      <span>{p.reached ? "Reached!" : `${p.monthsRemaining} months left`}</span>
                    </div>
                  </div>
                  <button
                    className="icon-btn goal-delete-btn"
                    onClick={() => handleDeleteGoal(g.id)}
                    aria-label={`Delete ${g.name}`}
                    type="button"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>

                <div className="goal-progress-wrapper">
                  <div className="goal-progress-track">
                    <div
                      className="goal-progress-bar"
                      style={{
                        background: progressBarColor(p),
                        width: `${Math.min(pct, 100)}%`,
                      }}
                    />
                  </div>
                  <div className="goal-amounts">
                    <span>
                      {fmtMoney(g.savedSoFar)} / {fmtMoney(g.targetAmount)}
                    </span>
                    <span className={`goal-pct ${p.reached ? "goal-pct--reached" : ""}`}>
                      {pct}%
                    </span>
                  </div>
                </div>

                <div className="goal-stats">
                  <div className="goal-stat">
                    <div className="goal-meta-label">Save / month</div>
                    <div className="goal-meta-value">{fmtMoney(p.monthlySavingNeeded)}</div>
                    <div
                      className={`goal-meta-note ${isOnTrack || p.reached ? "goal-meta-note--on-track" : "goal-meta-note--off-track"}`}
                    >
                      {p.reached ? "Done" : isOnTrack ? "On track" : "Needs more"}
                    </div>
                  </div>

                  <div className="goal-stat">
                    <div className="goal-meta-label">Month reached</div>
                    <div
                      className={`goal-month-value ${p.reached ? "goal-month-value--reached" : ""}`}
                    >
                      {monthLabel(p.monthReached)}
                    </div>
                    {p.milestone !== "none" ? (
                      <div className={`goal-milestone goal-milestone--${p.milestone}`}>
                        {milestoneLabel(p.milestone)}
                      </div>
                    ) : (
                      <div className="goal-meta-note">Keep going</div>
                    )}
                  </div>

                  <label className="goal-stat goal-saved-input-wrapper">
                    <span className="goal-meta-label">Saved so far</span>
                    <input
                      className="goal-saved-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={g.savedSoFar}
                      onChange={(e) => handleSaveChange(g.id, e.target.value)}
                    />
                  </label>
                </div>
              </article>
            );
          })
        )}
      </section>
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
