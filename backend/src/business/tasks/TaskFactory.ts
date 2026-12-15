import type { EventOf } from "../shared/DomainEvent.js";
import type { TaskRecord } from "../../data/tasks/TaskRecord.js";

export class TaskFactory {
  public createNormalTask(
    phaseId: number,
    title: string,
    description: string,
    deadline: string,
    assigneeId: number | null,
  ): Omit<TaskRecord, "id"> {
    return { phaseId, title, description, deadline, status: "TODO", type: "NORMAL", assigneeId, correctionComment: null, photoIds: [] };
  }

  public createCorrectionTask(event: EventOf<"CorrectionRequested">, deadline: string): Omit<TaskRecord, "id"> {
    return {
      phaseId: event.phaseId,
      title: `Correction: ${event.comment}`,
      description: event.comment,
      deadline,
      status: "TODO",
      type: "CORRECTION",
      assigneeId: null,
      correctionComment: event.comment,
      photoIds: [],
    };
  }
}
