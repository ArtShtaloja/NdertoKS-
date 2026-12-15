import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { ProgressReportRecord } from "./ProgressReportRecord.js";

interface ReportRow extends RowDataPacket {
  id: number;
  phase_id: number;
  author_id: number;
  description: string;
  created_at: string;
}

interface PhotoRow extends RowDataPacket {
  report_id: number;
  photo_id: number;
}

interface CreatedAtRow extends RowDataPacket {
  created_at: string;
}

/** SQL for `progress_reports` and the report-to-photo links in `progress_report_photos`. */
export class ProgressReportRepository {
  /** Saves the report and its photo links in one transaction. The server sets `createdAt` (UTC). */
  public async insert(report: Omit<ProgressReportRecord, "id" | "createdAt">): Promise<ProgressReportRecord> {
    // Same order as findByPhase returns them; a photo listed twice is linked once.
    const photoIds = [...new Set(report.photoIds)].sort((x, y) => x - y);
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [insert] = await connection.execute<ResultSetHeader>(
        "INSERT INTO progress_reports (phase_id, author_id, description, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())",
        [report.phaseId, report.authorId, report.description],
      );
      const reportId = insert.insertId;
      if (photoIds.length > 0) {
        await connection.query("INSERT INTO progress_report_photos (report_id, photo_id) VALUES ?", [
          photoIds.map((photoId) => [reportId, photoId]),
        ]);
      }
      const [rows] = await connection.execute<CreatedAtRow[]>(
        "SELECT DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at FROM progress_reports WHERE id = ?",
        [reportId],
      );
      await connection.commit();
      return {
        id: reportId,
        phaseId: report.phaseId,
        authorId: report.authorId,
        description: report.description,
        photoIds,
        createdAt: rows[0].created_at,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /** The reports of a phase, newest first, each with its photo ids. */
  public async findByPhase(phaseId: number): Promise<ProgressReportRecord[]> {
    const pool = Database.getPool();
    const [reports] = await pool.execute<ReportRow[]>(
      "SELECT r.id, r.phase_id, r.author_id, r.description, " +
        "DATE_FORMAT(r.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at " +
        "FROM progress_reports r WHERE r.phase_id = ? ORDER BY r.created_at DESC, r.id DESC",
      [phaseId],
    );
    if (reports.length === 0) return [];

    const [photos] = await pool.query<PhotoRow[]>(
      "SELECT report_id, photo_id FROM progress_report_photos WHERE report_id IN (?) ORDER BY photo_id",
      [reports.map((report) => report.id)],
    );
    const photoIdsByReport = new Map<number, number[]>();
    for (const photo of photos) {
      const ids = photoIdsByReport.get(photo.report_id) ?? [];
      ids.push(photo.photo_id);
      photoIdsByReport.set(photo.report_id, ids);
    }

    return reports.map((row) => ({
      id: row.id,
      phaseId: row.phase_id,
      authorId: row.author_id,
      description: row.description,
      photoIds: photoIdsByReport.get(row.id) ?? [],
      createdAt: row.created_at,
    }));
  }
}
