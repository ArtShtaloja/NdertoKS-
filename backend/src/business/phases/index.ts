import { PhaseRepository } from "../../data/phases/PhaseRepository.js";
import { PhaseReviewRepository } from "../../data/phases/PhaseReviewRepository.js";
import { ProgressReportRepository } from "../../data/phases/ProgressReportRepository.js";
import { LocalFileStorage } from "../../data/shared/LocalFileStorage.js";
import { budgetFacade } from "../budget/index.js";
import { projectsFacade } from "../projects/index.js";
import { EventBus } from "../shared/EventBus.js";
import { tasksFacade } from "../tasks/index.js";
import type { IPhasesFacade } from "./IPhasesFacade.js";
import { PhaseService } from "./PhaseService.js";
import { PhasesFacade } from "./PhasesFacade.js";

/**
 * The phases module's one facade instance, built once at startup (DDD §4.2).
 * It uses the real facades of D (roles), C (tasks) and B (costs), and B's shared FileStorage to check
 * the photos of a progress report.
 */
export const phasesFacade: IPhasesFacade = new PhasesFacade(
  new PhaseService(
    new PhaseRepository(),
    new ProgressReportRepository(),
    new PhaseReviewRepository(),
    projectsFacade,
    tasksFacade,
    budgetFacade,
    new LocalFileStorage(),
    EventBus.getInstance(),
  ),
);

/** Called once at startup by app.ts. The phases module publishes events but subscribes to none. */
export function registerEventHandlers(_bus: EventBus): void {}
