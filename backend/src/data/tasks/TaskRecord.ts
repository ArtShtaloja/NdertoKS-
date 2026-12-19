import type { TaskStatus, TaskType } from "../../business/tasks/ITasksFacade.js"; // Importon varësinë që përdor ky skedar.

export interface TaskRecord { // Deklaron tipin ose klasën kryesore të këtij skedari.
  id: number; // Vendos vlerën e fushës përkatëse.
  phaseId: number; // Vendos vlerën e fushës përkatëse.
  title: string; // Vendos vlerën e fushës përkatëse.
  description: string; // Vendos vlerën e fushës përkatëse.
  deadline: string; // Vendos vlerën e fushës përkatëse.
  status: TaskStatus; // Vendos vlerën e fushës përkatëse.
  type: TaskType; // Vendos vlerën e fushës përkatëse.
  assigneeId: number | null; // Vendos vlerën e fushës përkatëse.
  companyMemberId: number | null;
  correctionComment: string | null; // Vendos vlerën e fushës përkatëse.
  photoIds: number[]; // Vendos vlerën e fushës përkatëse.
} // Mbyll bllokun e hapur më sipër.
