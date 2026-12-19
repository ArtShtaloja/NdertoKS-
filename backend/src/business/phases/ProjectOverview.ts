import type { PhaseCostSummary } from "../budget/PhaseCostSummary.js";
import type { PhaseTaskSummary } from "../tasks/ITasksFacade.js";
import type { Phase } from "./Phase.js";

/** All phases of a project in their order, each with its tasks and costs (DDD §1.2 I). */
export interface ProjectOverview {
  projectId: number;
  phases: Array<{
    phase: Phase;
    tasks: PhaseTaskSummary;
    /** null for the architect and the worker. */
    costs: PhaseCostSummary | null;
  }>;
}
