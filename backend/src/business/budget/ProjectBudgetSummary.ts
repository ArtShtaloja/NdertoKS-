import type { PhaseCostSummary } from "./PhaseCostSummary.js";

export interface ProjectBudgetSummary {
  projectId: number;
  planned: number;
  spent: number;
  remaining: number;
  phases: Array<PhaseCostSummary & { phaseId: number; phaseName: string }>;
  categories: Array<{ category: string; amountCents: number }>;
}
