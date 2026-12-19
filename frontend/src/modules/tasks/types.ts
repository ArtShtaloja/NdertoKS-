export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskType = "NORMAL" | "CORRECTION";

export interface Task {
  id: number;
  phaseId: number;
  title: string;
  description: string;
  deadline: string;
  status: TaskStatus;
  type: TaskType;
  assigneeId: number | null;
  photoIds: number[];
  correctionComment: string | null;
  overdue?: boolean;
}

export interface ProjectOption {
  id: number;
  name: string;
}

export interface ProjectMember {
  id: number;
  userId: number;
  name: string;
  role: "OWNER" | "COMPANY" | "ARCHITECT" | "WORKER";
  status: "ACTIVE" | "REMOVED";
  companyMemberId: number | null;
}

export interface PhaseOption {
  id: number;
  name: string;
  status: string;
}

export interface PhaseDetail {
  phase: PhaseOption & { projectId: number };
}
