import type { EventOf } from "../shared/DomainEvent.js";
import type { TaskService } from "./TaskService.js";

export class PhaseApprovedHandler {
  public constructor(private readonly service: TaskService) {}
  public handle(event: EventOf<"PhaseApproved">): Promise<void> {
    return this.service.closePhase(event.phaseId);
  }
}
