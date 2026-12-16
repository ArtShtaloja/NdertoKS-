import type { EventOf } from "../shared/DomainEvent.js";
import type { BudgetService } from "./BudgetService.js";

/** Closes the phase budget after the phases module publishes PhaseApproved. */
export class PhaseApprovedHandler {
  public constructor(private readonly service: BudgetService) {}

  public async handle(event: EventOf<"PhaseApproved">): Promise<void> {
    await this.service.closePhaseBudget(event.phaseId);
  }
}
