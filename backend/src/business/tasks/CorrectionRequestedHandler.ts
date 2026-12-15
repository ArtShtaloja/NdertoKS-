import type { EventOf } from "../shared/DomainEvent.js"; // Importon varësinë që përdor ky skedar.
import type { TaskService } from "./TaskService.js"; // Importon varësinë që përdor ky skedar.

export class CorrectionRequestedHandler { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public constructor(private readonly service: TaskService) {} // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
  public handle(event: EventOf<"CorrectionRequested">): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    return this.service.createCorrectionTask(event); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.
} // Mbyll bllokun e hapur më sipër.
