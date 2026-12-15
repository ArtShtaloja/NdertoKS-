import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { PhaseRecord } from "./PhaseRecord.js";
import type { PhaseReviewRecord } from "./PhaseReviewRecord.js";

interface PhaseRow extends RowDataPacket {
  id: number;
  project_id: number;
  name: string;
  sort_order: number;
  status: string;
  planned_start: string;
  planned_end: string;
}

interface DecidedAtRow extends RowDataPacket {
  decided_at: string;
}

// DATE_FORMAT keeps the dates as text. A JS Date would shift them by the time zone.
const PHASE_COLUMNS =
  "id, project_id, name, sort_order, status, " +
  "DATE_FORMAT(planned_start, '%Y-%m-%d') AS planned_start, DATE_FORMAT(planned_end, '%Y-%m-%d') AS planned_end";

/** SQL for the `phases` table, and for `phase_reviews` when a decision changes the phase status. */
export class PhaseRepository {
  public async insert(phase: Omit<PhaseRecord, "id">): Promise<PhaseRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO phases (project_id, name, sort_order, status, planned_start, planned_end) VALUES (?, ?, ?, ?, ?, ?)",
      [phase.projectId, phase.name, phase.order, phase.status, phase.plannedStart, phase.plannedEnd],
    );
    return { id: result.insertId, ...phase };
  }

  public async findById(phaseId: number): Promise<PhaseRecord | null> {
    const [rows] = await Database.getPool().execute<PhaseRow[]>(
      `SELECT ${PHASE_COLUMNS} FROM phases WHERE id = ? LIMIT 1`,
      [phaseId],
    );
    const row = rows[0];
    return row ? this.toRecord(row) : null;
  }

  public async findByProject(projectId: number): Promise<PhaseRecord[]> {
    const [rows] = await Database.getPool().execute<PhaseRow[]>(
      `SELECT ${PHASE_COLUMNS} FROM phases WHERE project_id = ? ORDER BY sort_order, id`,
      [projectId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  /** Changes the status only if it is still `from`. Returns false if another request changed it first. */
  public async updateStatus(phaseId: number, from: string, to: string): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "UPDATE phases SET status = ? WHERE id = ? AND status = ?",
      [to, phaseId, from],
    );
    return result.affectedRows === 1;
  }

  /**
   * Saves the new status and the owner's decision in one transaction, only if the status is still `from`.
   * Returns the saved decision, or null (and saves nothing) if another request changed the status first.
   */
  public async saveDecision(
    phaseId: number,
    from: string,
    to: string,
    review: Pick<PhaseReviewRecord, "decision" | "comment" | "decidedBy">,
  ): Promise<PhaseReviewRecord | null> {
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [update] = await connection.execute<ResultSetHeader>(
        "UPDATE phases SET status = ? WHERE id = ? AND status = ?",
        [to, phaseId, from],
      );
      if (update.affectedRows !== 1) {
        await connection.rollback();
        return null;
      }

      const [insert] = await connection.execute<ResultSetHeader>(
        "INSERT INTO phase_reviews (phase_id, decision, comment, decided_by, decided_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())",
        [phaseId, review.decision, review.comment, review.decidedBy],
      );
      const [rows] = await connection.execute<DecidedAtRow[]>(
        "SELECT DATE_FORMAT(decided_at, '%Y-%m-%dT%H:%i:%sZ') AS decided_at FROM phase_reviews WHERE id = ?",
        [insert.insertId],
      );
      await connection.commit();
      return {
        id: insert.insertId,
        phaseId,
        decision: review.decision,
        comment: review.comment,
        decidedBy: review.decidedBy,
        decidedAt: rows[0].decided_at,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  private toRecord(row: PhaseRow): PhaseRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      name: row.name,
      order: row.sort_order,
      status: row.status,
      plannedStart: row.planned_start,
      plannedEnd: row.planned_end,
    };
  }
}
