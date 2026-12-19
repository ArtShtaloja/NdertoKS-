import type { EventOf } from "../shared/DomainEvent.js";
import type { TaskService } from "./TaskService.js";

export class ProjectMemberRemovedHandler {
  public constructor(private readonly service: TaskService) {}

  public async handle(event: EventOf<"ProjectMemberRemoved">): Promise<void> {
    if (event.role === "WORKER") await this.service.unassignRemovedWorker(event.projectId, event.userId);
  }
}
