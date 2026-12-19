import { EventBus } from "../shared/EventBus.js";
import { projectsFacade } from "../projects/index.js";
import { TaskRepository } from "../../data/tasks/TaskRepository.js";
import { CorrectionRequestedHandler } from "./CorrectionRequestedHandler.js";
import { PhaseApprovedHandler } from "./PhaseApprovedHandler.js";
import type { ITasksFacade } from "./ITasksFacade.js";
import { TaskFactory } from "./TaskFactory.js";
import { TaskService } from "./TaskService.js";
import { TasksFacade } from "./TasksFacade.js";
import { TaskFilePhotoVerifier } from "./TaskFilePhotoVerifier.js";
import { LocalFileStorage } from "../../data/shared/LocalFileStorage.js";
import { ProjectMemberRemovedHandler } from "./ProjectMemberRemovedHandler.js";
import { ProjectWorkerCompanyChangedHandler } from "./ProjectWorkerCompanyChangedHandler.js";

const service = new TaskService(
  new TaskRepository(),
  projectsFacade,
  new TaskFactory(),
  EventBus.getInstance(),
  new TaskFilePhotoVerifier(new LocalFileStorage()),
);

export const tasksFacade: ITasksFacade = new TasksFacade(service);

export function registerEventHandlers(bus: EventBus): void {
  const correctionHandler = new CorrectionRequestedHandler(service);
  const approvedHandler = new PhaseApprovedHandler(service);
  const memberRemovedHandler = new ProjectMemberRemovedHandler(service);
  const companyChangedHandler = new ProjectWorkerCompanyChangedHandler(service);
  bus.subscribe("CorrectionRequested", (event) => correctionHandler.handle(event));
  bus.subscribe("PhaseApproved", (event) => approvedHandler.handle(event));
  bus.subscribe("ProjectMemberRemoved", (event) => memberRemovedHandler.handle(event));
  bus.subscribe("ProjectWorkerCompanyChanged", (event) => companyChangedHandler.handle(event));
}
