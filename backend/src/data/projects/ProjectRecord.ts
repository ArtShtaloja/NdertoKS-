/** One row from the projects table. Dates are kept as ISO date strings. */
export interface ProjectRecord {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly municipality: string;
  readonly startDate: string;
  readonly plannedEndDate: string;
}
