import type { EventOf } from "../shared/DomainEvent.js";
import type { TaskService } from "./TaskService.js";

export class ProjectWorkerCompanyChangedHandler {
  public constructor(private readonly service: TaskService) {}

  public async handle(event: EventOf<"ProjectWorkerCompanyChanged">): Promise<void> {
    await this.service.unassignWorkerAfterCompanyChange(event.projectId, event.workerId, event.toCompanyMemberId);
  }
}
