/** One row of `progress_reports`, with the ids of its photos from `progress_report_photos`. */
export interface ProgressReportRecord {
  id: number;
  phaseId: number;
  authorId: number;
  description: string;
  photoIds: number[];
  createdAt: string;
}
