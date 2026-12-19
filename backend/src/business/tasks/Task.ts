import type { TaskRecord } from "../../data/tasks/TaskRecord.js"; // Importon varësinë që përdor ky skedar.
import type { TaskStatus, TaskType } from "./ITasksFacade.js"; // Importon varësinë që përdor ky skedar.

export class Task { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public readonly id: number; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly phaseId: number; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly title: string; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly description: string; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly deadline: string; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly status: TaskStatus; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly type: TaskType; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly assigneeId: number | null; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly correctionComment: string | null; // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  public readonly photoIds: number[]; // Përcakton vetinë që ruan këtë të dhënë ose varësi.

  public constructor(record: TaskRecord) { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    this.id = record.id; // Kryen pjesën përkatëse të logjikës së modulit.
    this.phaseId = record.phaseId; // Kryen pjesën përkatëse të logjikës së modulit.
    this.title = record.title; // Kryen pjesën përkatëse të logjikës së modulit.
    this.description = record.description; // Kryen pjesën përkatëse të logjikës së modulit.
    this.deadline = record.deadline; // Kryen pjesën përkatëse të logjikës së modulit.
    this.status = record.status; // Kryen pjesën përkatëse të logjikës së modulit.
    this.type = record.type; // Kryen pjesën përkatëse të logjikës së modulit.
    this.assigneeId = record.assigneeId; // Kryen pjesën përkatëse të logjikës së modulit.
    this.correctionComment = record.correctionComment; // Kryen pjesën përkatëse të logjikës së modulit.
    this.photoIds = [...record.photoIds]; // Kryen pjesën përkatëse të logjikës së modulit.
  } // Mbyll bllokun e hapur më sipër.

  public isOverdue(now: Date): boolean { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; // Local calendar date, like the deadline.
    return this.status !== "DONE" && this.deadline < today; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.
} // Mbyll bllokun e hapur më sipër.
