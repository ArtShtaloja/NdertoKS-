import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { PhaseBudgetRecord } from "./PhaseBudgetRecord.js";

interface BudgetRow extends RowDataPacket {
  id: number;
  phase_id: number;
  planned_amount_cents: number;
  status: "OPEN" | "CLOSED";
}

interface PhaseContextRow extends RowDataPacket {
  project_id: number;
  status: string;
  name: string;
}

export interface ProjectPhaseBudgetRow {
  phaseId: number;
  phaseName: string;
  plannedAmountCents: number;
  status: "OPEN" | "CLOSED" | null;
}

const COLUMNS = "id, phase_id, planned_amount_cents, status";

/** Persistence for phase_budgets and the phase context needed for role checks. */
export class BudgetRepository {
  public async findByPhase(phaseId: number): Promise<PhaseBudgetRecord | null> {
    const [rows] = await Database.getPool().execute<BudgetRow[]>(
      `SELECT ${COLUMNS} FROM phase_budgets WHERE phase_id = ? LIMIT 1`,
      [phaseId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async insert(phaseId: number, plannedAmountCents: number): Promise<PhaseBudgetRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO phase_budgets (phase_id, planned_amount_cents, status) VALUES (?, ?, 'OPEN')",
      [phaseId, plannedAmountCents],
    );
    return { id: result.insertId, phaseId, plannedAmountCents, status: "OPEN" };
  }

  public async updateAmount(phaseId: number, amountCents: number): Promise<PhaseBudgetRecord | null> {
    await Database.getPool().execute<ResultSetHeader>(
      "UPDATE phase_budgets SET planned_amount_cents = ? WHERE phase_id = ? AND status = 'OPEN'",
      [amountCents, phaseId],
    );
    const saved = await this.findByPhase(phaseId);
    return saved?.status === "OPEN" && saved.plannedAmountCents === amountCents ? saved : null;
  }

  public async close(phaseId: number): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "UPDATE phase_budgets SET status = 'CLOSED' WHERE phase_id = ? AND status = 'OPEN'",
      [phaseId],
    );
    return result.affectedRows === 1;
  }

  public async findPhaseContext(phaseId: number): Promise<{ projectId: number; status: string; name: string } | null> {
    const [rows] = await Database.getPool().execute<PhaseContextRow[]>(
      "SELECT project_id, status, name FROM phases WHERE id = ? LIMIT 1",
      [phaseId],
    );
    return rows[0] ? { projectId: rows[0].project_id, status: rows[0].status, name: rows[0].name } : null;
  }

  public async findByProject(projectId: number): Promise<ProjectPhaseBudgetRow[]> {
    interface ProjectPhaseRow extends RowDataPacket {
      phase_id: number;
      name: string;
      planned_amount_cents: number | null;
      status: "OPEN" | "CLOSED" | null;
    }
    const [rows] = await Database.getPool().execute<ProjectPhaseRow[]>(
      `SELECT p.id AS phase_id, p.name, b.planned_amount_cents, b.status
       FROM phases p LEFT JOIN phase_budgets b ON b.phase_id = p.id
       WHERE p.project_id = ? ORDER BY p.sort_order, p.id`,
      [projectId],
    );
    return rows.map((row) => ({
      phaseId: row.phase_id,
      phaseName: row.name,
      plannedAmountCents: row.planned_amount_cents ?? 0,
      status: row.status ?? null,
    }));
  }

  private toRecord(row: BudgetRow): PhaseBudgetRecord {
    return {
      id: row.id,
      phaseId: row.phase_id,
      plannedAmountCents: row.planned_amount_cents,
      status: row.status,
    };
  }
}
