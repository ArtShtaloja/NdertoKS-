import type { EventBus } from "../shared/EventBus.js";
import { EventBus as SharedEventBus } from "../shared/EventBus.js";
import { InvitationRepository } from "../../data/projects/InvitationRepository.js";
import { ProjectMemberRepository } from "../../data/projects/ProjectMemberRepository.js";
import { ProjectRepository } from "../../data/projects/ProjectRepository.js";
import type { IProjectsFacade } from "./IProjectsFacade.js";
import { ProjectsFacade } from "./ProjectsFacade.js";
import { ProjectService } from "./ProjectService.js";

export const projectsFacade: IProjectsFacade = new ProjectsFacade(
  new ProjectService(
    new ProjectRepository(),
    new ProjectMemberRepository(),
    new InvitationRepository(),
    SharedEventBus.getInstance(),
  ),
);

/** Called once at startup by app.ts. Subscribe this module's event handlers here. */
export function registerEventHandlers(_bus: EventBus): void {}
