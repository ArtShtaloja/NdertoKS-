// Gjendjet e detyrës të përcaktuara në kontratën e modulit (SAD §4.5).
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

// Llojet e detyrave të përcaktuara për modulin.
export type TaskType = "NORMAL" | "CORRECTION";

// Forma publike e detyrës që kthen TasksFacade. Datat në API përdorin formatin ISO.
export interface Task {
  readonly id: number;
  readonly phaseId: number;
  readonly title: string;
  readonly description: string;
  readonly deadline: string;
  readonly status: TaskStatus;
  readonly type: TaskType;
  readonly assigneeId: number | null;
  readonly correctionComment: string | null;
  isOverdue(now: Date): boolean;
}

// Numërimet që përdor moduli Fazat për të vendosur nëse faza mund të dorëzohet për aprovim.
export interface PhaseTaskSummary {
  readonly total: number;
  readonly done: number;
  readonly open: number;
  readonly overdue: number;
}

// Detyrë e listuar me treguesin e vonesës të llogaritur gjatë leximit.
export type PhaseTask = Task & { readonly overdue: boolean };

// Pika e vetme publike hyrëse në modulin e detyrave.
// Emrat e metodave, parametrat dhe format e rezultateve ndjekin SAD §4.5.
// Promise përdoret sepse veprimet që lexojnë ose ruajnë të dhëna janë asinkrone.
export interface ITasksFacade {
  createTask(
    phaseId: number,
    title: string,
    description: string,
    deadline: string,
    assigneeId?: number,
  ): Promise<Task>;

  assignTask(taskId: number, workerId: number): Promise<void>;

  updateStatus(
    taskId: number,
    status: TaskStatus,
    photoIds?: number[],
  ): Promise<void>;

  getMyTasks(workerId: number): Promise<Task[]>;

  getPhaseTaskSummary(phaseId: number): Promise<PhaseTaskSummary>;

  getPhaseTasks(phaseId: number): Promise<PhaseTask[]>;
}
