import type { EventOf } from "../shared/DomainEvent.js"; // Importon varësinë që përdor ky skedar.
import type { TaskRecord } from "../../data/tasks/TaskRecord.js"; // Importon varësinë që përdor ky skedar.

export class TaskFactory { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public createNormalTask( // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    phaseId: number, // Vendos vlerën e fushës përkatëse.
    title: string, // Vendos vlerën e fushës përkatëse.
    description: string, // Vendos vlerën e fushës përkatëse.
    deadline: string, // Vendos vlerën e fushës përkatëse.
    assigneeId: number | null, // Vendos vlerën e fushës përkatëse.
    companyMemberId: number | null = null,
  ): Omit<TaskRecord, "id"> { // Kryen pjesën përkatëse të logjikës së modulit.
    return { phaseId, title, description, deadline, status: "TODO", type: "NORMAL", assigneeId, companyMemberId, correctionComment: null, photoIds: [] }; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public createCorrectionTask(event: EventOf<"CorrectionRequested">, deadline: string): Omit<TaskRecord, "id"> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    return { // Kthen rezultatin e operacionit.
      phaseId: event.phaseId, // Vendos vlerën e fushës përkatëse.
      title: `Correction: ${event.comment}`.slice(0, 255), // tasks.title is VARCHAR(255); the full comment stays in description.
      description: event.comment, // Vendos vlerën e fushës përkatëse.
      deadline, // Kryen pjesën përkatëse të logjikës së modulit.
      status: "TODO", // Vendos vlerën e fushës përkatëse.
      type: "CORRECTION", // Vendos vlerën e fushës përkatëse.
      assigneeId: null, // Vendos vlerën e fushës përkatëse.
      companyMemberId: null,
      correctionComment: event.comment, // Vendos vlerën e fushës përkatëse.
      photoIds: [], // Vendos vlerën e fushës përkatëse.
    }; // Mbyll bllokun e hapur më sipër.
  } // Mbyll bllokun e hapur më sipër.
} // Mbyll bllokun e hapur më sipër.
