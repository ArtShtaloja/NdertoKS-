import type { TaskRecord } from "../../data/tasks/TaskRecord.js";
import type { TaskStatus, TaskType } from "./ITasksFacade.js";

export class Task {
  public readonly id: number;
  public readonly phaseId: number;
  public readonly title: string;
  public readonly description: string;
  public readonly deadline: string;
  public readonly status: TaskStatus;
  public readonly type: TaskType;
  public readonly assigneeId: number | null;
  public readonly correctionComment: string | null;
  public readonly photoIds: number[];

  public constructor(record: TaskRecord) {
    this.id = record.id;
    this.phaseId = record.phaseId;
    this.title = record.title;
    this.description = record.description;
    this.deadline = record.deadline;
    this.status = record.status;
    this.type = record.type;
    this.assigneeId = record.assigneeId;
    this.correctionComment = record.correctionComment;
    this.photoIds = [...record.photoIds];
  }

  public isOverdue(now: Date): boolean {
    return this.status !== "DONE" && this.deadline < now.toISOString().slice(0, 10);
  }
}
