import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { ExpenseRecord } from "./ExpenseRecord.js";

interface ExpenseRow extends RowDataPacket {
  id: number;
  phase_id: number;
  amount_cents: number;
  category: string;
  date: string;
  description: string;
  status: ExpenseRecord["status"];
  dispute_reason: string | null;
  invoice_id: number | null;
}

interface SumRow extends RowDataPacket { spent: number | null }
interface CategoryRow extends RowDataPacket { category: string; amount_cents: number }

const COLUMNS = "id, phase_id, amount_cents, category, DATE_FORMAT(expense_date, '%Y-%m-%d') AS date, description, status, dispute_reason, invoice_id";
const ALIASED_COLUMNS = "e.id, e.phase_id, e.amount_cents, e.category, DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS date, e.description, e.status, e.dispute_reason, e.invoice_id";

/** Persistence for expenses; planned and spent totals are always derived from source rows. */
export class ExpenseRepository {
  public async insert(expense: Omit<ExpenseRecord, "id">): Promise<ExpenseRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO expenses (phase_id, amount_cents, category, expense_date, description, status, dispute_reason, invoice_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [expense.phaseId, expense.amountCents, expense.category, expense.date, expense.description, expense.status, expense.disputeReason, expense.invoiceId],
    );
    return { id: result.insertId, ...expense };
  }

  public async findById(expenseId: number): Promise<ExpenseRecord | null> {
    const [rows] = await Database.getPool().execute<ExpenseRow[]>(
      `SELECT ${COLUMNS} FROM expenses WHERE id = ? LIMIT 1`,
      [expenseId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async findByProject(projectId: number): Promise<ExpenseRecord[]> {
    const [rows] = await Database.getPool().execute<ExpenseRow[]>(
      `SELECT ${ALIASED_COLUMNS}
       FROM expenses e INNER JOIN phases p ON p.id = e.phase_id
       WHERE p.project_id = ? ORDER BY e.expense_date DESC, e.id DESC`,
      [projectId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  public async findByPhase(phaseId: number): Promise<ExpenseRecord[]> {
    const [rows] = await Database.getPool().execute<ExpenseRow[]>(
      `SELECT ${COLUMNS} FROM expenses WHERE phase_id = ? ORDER BY expense_date DESC, id DESC`,
      [phaseId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  public async update(expense: ExpenseRecord, expectedStatus: ExpenseRecord["status"]): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      `UPDATE expenses SET amount_cents = ?, category = ?, expense_date = ?, description = ?, status = ?, dispute_reason = ?, invoice_id = ?
       WHERE id = ? AND status = ?`,
      [expense.amountCents, expense.category, expense.date, expense.description, expense.status, expense.disputeReason, expense.invoiceId, expense.id, expectedStatus],
    );
    return result.affectedRows === 1;
  }

  public async sumByPhase(phaseId: number): Promise<number> {
    const [rows] = await Database.getPool().execute<SumRow[]>(
      "SELECT COALESCE(SUM(amount_cents), 0) AS spent FROM expenses WHERE phase_id = ?",
      [phaseId],
    );
    return Number(rows[0]?.spent ?? 0);
  }

  public async sumByCategory(projectId: number): Promise<Array<{ category: string; amountCents: number }>> {
    const [rows] = await Database.getPool().execute<CategoryRow[]>(
      `SELECT e.category, SUM(e.amount_cents) AS amount_cents
       FROM expenses e INNER JOIN phases p ON p.id = e.phase_id
       WHERE p.project_id = ? GROUP BY e.category ORDER BY e.category`,
      [projectId],
    );
    return rows.map((row) => ({ category: row.category, amountCents: Number(row.amount_cents) }));
  }

  private toRecord(row: ExpenseRow): ExpenseRecord {
    return {
      id: row.id,
      phaseId: row.phase_id,
      amountCents: Number(row.amount_cents),
      category: row.category,
      date: row.date,
      description: row.description,
      status: row.status,
      disputeReason: row.dispute_reason,
      invoiceId: row.invoice_id,
    };
  }
}
