import assert from "node:assert/strict";
import test from "node:test";
import { calculateBudgetPercent, calculateOverallProgress, selectDashboardProject } from "./dashboardLogic.ts";

const projects = [
  { id: 1, updatedAt: "2026-12-01T10:00:00Z" },
  { id: 2, updatedAt: "2026-12-02T10:00:00Z" },
  { id: 3, updatedAt: "2026-12-03T10:00:00Z" },
];

test("selection returns null for no projects and the only available project", () => {
  assert.equal(selectDashboardProject([], undefined, undefined, new Map()), null);
  assert.equal(selectDashboardProject([projects[0]], undefined, undefined, new Map())?.id, 1);
});

test("persisted accessible selection wins and deleted selection falls back", () => {
  assert.equal(selectDashboardProject(projects, 2, 3, new Map())?.id, 2);
  assert.equal(selectDashboardProject(projects, 99, undefined, new Map([[1, "2026-12-18T08:00:00Z"], [3, "2026-12-18T09:00:00Z"]]))?.id, 3);
});

test("last opened ordering wins, then updatedAt breaks ties", () => {
  assert.equal(selectDashboardProject(projects, undefined, undefined, new Map([[1, "2026-12-18T08:00:00Z"], [2, "2026-12-18T10:00:00Z"]]))?.id, 2);
  assert.equal(selectDashboardProject(projects, undefined, undefined, new Map())?.id, 3);
});

test("progress and budget calculations handle empty phases and zero budget", () => {
  assert.equal(calculateOverallProgress([]), 0);
  assert.equal(calculateOverallProgress([{ progress: 100 }, { progress: 40 }]), 70);
  assert.equal(calculateBudgetPercent(100, 0), 0);
  assert.equal(calculateBudgetPercent(150, 100), 100);
  assert.equal(calculateBudgetPercent(25, 100), 25);
});
