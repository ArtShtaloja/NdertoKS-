/** One row of the `phases` table. The status is plain text here; business/phases turns it into a PhaseState. */
export interface PhaseRecord {
  id: number;
  projectId: number;
  name: string;
  order: number;
  status: string;
  plannedStart: string;
  plannedEnd: string;
}
