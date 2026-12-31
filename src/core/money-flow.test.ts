import { describe, expect, it } from "vite-plus/test";
import { computeMoneyFlow, resolvePeriod } from "./money-flow";
import type { FinancialData } from "./types";

const empty: FinancialData = {
  assets: [],
  expenses: [],
  networthHistory: [],
  extracts: [],
  goals: [],
  budgetLines: [],
  members: [],
  orKey: null,
  orModel: null,
};

describe("resolvePeriod", () => {
  it("resolves financial year from April", () => {
    const p = resolvePeriod({ kind: "financial-year" }, new Date("2026-12-15T00:00:00Z"));
    expect(p.start).toBe("2026-04");
    expect(p.end).toBe("2026-12");
    expect(p.label).toContain("FY 2026");
  });

  it("resolves last-n months", () => {
    const p = resolvePeriod({ kind: "last-n-months", n: 3 }, new Date("2026-05-10T00:00:00Z"));
    expect(p.start).toBe("2026-03");
    expect(p.end).toBe("2026-05");
  });
});

describe("computeMoneyFlow", () => {
  it("computes carry forward, money in, buckets, and leftover", () => {
    const data: FinancialData = {
      ...empty,
      assets: [
        { id: "a1", name: "Old cash", type: "cash", value: 1000, createdAt: "2026-03-01" },
        { id: "a2", name: "Allowance", type: "cash", value: 500, createdAt: "2026-04-02" },
        { id: "a3", name: "Saved", type: "savings", value: 200, createdAt: "2026-04-03" },
      ],
      expenses: [
        {
          id: "e1",
          category: "food",
          amount: 100,
          description: "Lunch",
          date: "2026-03-10",
          createdAt: "2026-03-10",
        },
        {
          id: "e2",
          category: "food",
          amount: 150,
          description: "Snacks",
          date: "2026-04-05",
          createdAt: "2026-04-05",
        },
        {
          id: "e3",
          category: "housing",
          amount: 80,
          description: "Hostel",
          date: "2026-04-06",
          createdAt: "2026-04-06",
        },
      ],
      budgetLines: [
        { id: "b1", category: "income", item: "Allowance", budgeted: 600 },
        { id: "b2", category: "fixed-spend", item: "Hostel", budgeted: 100 },
        { id: "b3", category: "variable-spend", item: "Food", budgeted: 200 },
        { id: "b4", category: "savings-debt", item: "Save", budgeted: 200 },
      ],
      goals: [
        {
          id: "g1",
          name: "Phone",
          targetAmount: 1000,
          savedSoFar: 300,
          targetDate: "2026-12",
          category: "gadgets",
          priority: "high",
        },
      ],
    };

    const flow = computeMoneyFlow(data, { kind: "this-month" }, new Date("2026-04-15T00:00:00Z"));

    expect(flow.carryForward).toBe(900); // 1000 asset before Apr - 100 expense before Apr
    expect(flow.moneyIn).toBe(700); // 500 + 200 cash/savings in Apr
    expect(flow.available).toBe(1600);
    expect(flow.expensesTotal).toBe(230); // fixed 80 + variable 150
    expect(flow.buckets.find((b) => b.id === "fixed-spend")?.actual).toBe(80);
    expect(flow.buckets.find((b) => b.id === "variable-spend")?.actual).toBe(150);
    expect(flow.buckets.find((b) => b.id === "savings-debt")?.actual).toBe(200); // savings asset in Apr
    expect(flow.leftOver).toBe(1170); // 1600 - 230 - 200
    expect(flow.goals[0].saved).toBe(300);
    expect(flow.goals[0].target).toBe(1000);
  });

  it("returns no carry-forward for from-beginning", () => {
    const data: FinancialData = {
      ...empty,
      assets: [{ id: "a1", name: "Cash", type: "cash", value: 100, createdAt: "2026-01-01" }],
    };
    const flow = computeMoneyFlow(
      data,
      { kind: "from-beginning" },
      new Date("2026-04-15T00:00:00Z"),
    );
    expect(flow.carryForward).toBe(0);
    expect(flow.moneyIn).toBe(100);
  });

  it("splits income and expenses by family member", () => {
    const data: FinancialData = {
      ...empty,
      assets: [
        {
          id: "a1",
          name: "Allowance",
          type: "cash",
          value: 500,
          createdAt: "2026-04-02",
          memberName: "Kavya",
        },
        {
          id: "a2",
          name: "Gift",
          type: "savings",
          value: 200,
          createdAt: "2026-04-03",
          memberName: "Aarav",
        },
        { id: "a3", name: "Loose cash", type: "cash", value: 50, createdAt: "2026-04-04" },
      ],
      expenses: [
        {
          id: "e1",
          category: "food",
          amount: 120,
          description: "Lunch",
          date: "2026-04-05",
          createdAt: "2026-04-05",
          memberName: "Kavya",
        },
        {
          id: "e2",
          category: "transport",
          amount: 80,
          description: "Bus",
          date: "2026-04-06",
          createdAt: "2026-04-06",
          memberName: "Aarav",
        },
        {
          id: "e3",
          category: "clothes",
          amount: 30,
          description: "Socks",
          date: "2026-04-07",
          createdAt: "2026-04-07",
        },
      ],
    };

    const flow = computeMoneyFlow(data, { kind: "this-month" }, new Date("2026-04-15T00:00:00Z"));

    expect(flow.incomeByMember).toEqual([
      { name: "Kavya", amount: 500 },
      { name: "Aarav", amount: 200 },
      { name: "Unassigned", amount: 50 },
    ]);
    expect(flow.expensesByMember).toEqual([
      { name: "Kavya", amount: 120 },
      { name: "Aarav", amount: 80 },
      { name: "Unassigned", amount: 30 },
    ]);
  });
});
