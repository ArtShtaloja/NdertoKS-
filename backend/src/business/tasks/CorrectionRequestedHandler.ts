import type { EventOf } from "../shared/DomainEvent.js";
import type { TaskService } from "./TaskService.js";

export class CorrectionRequestedHandler {
  public constructor(private readonly service: TaskService) {}
  public handle(event: EventOf<"CorrectionRequested">): Promise<void> {
    return this.service.createCorrectionTask(event);
  }
}
