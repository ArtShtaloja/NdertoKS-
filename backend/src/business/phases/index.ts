import { PhaseRepository } from "../../data/phases/PhaseRepository.js";
import { PhaseReviewRepository } from "../../data/phases/PhaseReviewRepository.js";
import { ProgressReportRepository } from "../../data/phases/ProgressReportRepository.js";
import { EventBus } from "../shared/EventBus.js";
import type { IPhasesFacade } from "./IPhasesFacade.js";
import { PhaseService } from "./PhaseService.js";
import { PhasesFacade } from "./PhasesFacade.js";
import { BudgetFacadeStub } from "./stubs/BudgetFacadeStub.js";
import { ProjectsFacadeStub } from "./stubs/ProjectsFacadeStub.js";
import { TasksFacadeStub } from "./stubs/TasksFacadeStub.js";

/**
 * The phases module's one facade instance, built once at startup (DDD §4.2).
 * The three stubs are temporary: replace each with the real facade from that module's index.ts
 * (projectsFacade, tasksFacade, budgetFacade) as soon as it exists. Only this file changes.
 */
export const phasesFacade: IPhasesFacade = new PhasesFacade(
  new PhaseService(
    new PhaseRepository(),
    new ProgressReportRepository(),
    new PhaseReviewRepository(),
    new ProjectsFacadeStub(),
    new TasksFacadeStub(),
    new BudgetFacadeStub(),
    EventBus.getInstance(),
  ),
);

/** Called once at startup by app.ts. The phases module publishes events but subscribes to none. */
export function registerEventHandlers(_bus: EventBus): void {}
