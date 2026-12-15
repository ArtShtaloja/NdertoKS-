import type { RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { PhaseReviewRecord } from "./PhaseReviewRecord.js";

interface PhaseReviewRow extends RowDataPacket {
  id: number;
  phase_id: number;
  decision: string;
  comment: string;
  decided_by: number;
  decided_at: string;
}

/**
 * Reads the owner's decisions. New decisions are saved by PhaseRepository.saveDecision, together with
 * the status change. On purpose there is no method that updates or deletes a decision.
 */
export class PhaseReviewRepository {
  /** The decisions on a phase, newest first. */
  public async findByPhase(phaseId: number): Promise<PhaseReviewRecord[]> {
    const [rows] = await Database.getPool().execute<PhaseReviewRow[]>(
      "SELECT pr.id, pr.phase_id, pr.decision, pr.comment, pr.decided_by, " +
        "DATE_FORMAT(pr.decided_at, '%Y-%m-%dT%H:%i:%sZ') AS decided_at " +
        "FROM phase_reviews pr WHERE pr.phase_id = ? ORDER BY pr.decided_at DESC, pr.id DESC",
      [phaseId],
    );
    return rows.map((row) => ({
      id: row.id,
      phaseId: row.phase_id,
      decision: row.decision,
      comment: row.comment,
      decidedBy: row.decided_by,
      decidedAt: row.decided_at,
    }));
  }
}
