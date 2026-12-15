import type { ProgressReportRecord } from "../../data/phases/ProgressReportRecord.js";

/** The company's update on the work in a phase, with its photos. */
export class ProgressReport {
  public readonly id: number;
  public readonly phaseId: number;
  public readonly authorId: number;
  public readonly description: string;
  public readonly photoIds: number[];
  public readonly createdAt: string;

  public constructor(record: ProgressReportRecord) {
    this.id = record.id;
    this.phaseId = record.phaseId;
    this.authorId = record.authorId;
    this.description = record.description;
    this.photoIds = [...record.photoIds];
    this.createdAt = record.createdAt;
  }
}
