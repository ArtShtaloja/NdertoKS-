import { EventBus } from "../shared/EventBus.js";
import { projectsFacade } from "../projects/index.js";
import { TaskRepository } from "../../data/tasks/TaskRepository.js";
import { CorrectionRequestedHandler } from "./CorrectionRequestedHandler.js";
import { PhaseApprovedHandler } from "./PhaseApprovedHandler.js";
import type { ITasksFacade } from "./ITasksFacade.js";
import { TaskFactory } from "./TaskFactory.js";
import { TaskService, type TaskPhotoVerifier } from "./TaskService.js";
import { TasksFacade } from "./TasksFacade.js";

class TemporaryTaskPhotoVerifier implements TaskPhotoVerifier {
  public readonly photoProofRequired = false;
  public async assertPhotosBelongToProject(_projectId: number, _photoIds: readonly number[]): Promise<void> {}
}

const service = new TaskService(
  new TaskRepository(),
  projectsFacade,
  new TaskFactory(),
  EventBus.getInstance(),
  new TemporaryTaskPhotoVerifier(),
);

export const tasksFacade: ITasksFacade = new TasksFacade(service);

export function registerEventHandlers(bus: EventBus): void {
  const correctionHandler = new CorrectionRequestedHandler(service);
  const approvedHandler = new PhaseApprovedHandler(service);
  bus.subscribe("CorrectionRequested", (event) => correctionHandler.handle(event));
  bus.subscribe("PhaseApproved", (event) => approvedHandler.handle(event));
}
