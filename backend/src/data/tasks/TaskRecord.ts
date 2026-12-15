import type { TaskStatus, TaskType } from "../../business/tasks/ITasksFacade.js";

export interface TaskRecord {
  id: number;
  phaseId: number;
  title: string;
  description: string;
  deadline: string;
  status: TaskStatus;
  type: TaskType;
  assigneeId: number | null;
  correctionComment: string | null;
  photoIds: number[];
}
