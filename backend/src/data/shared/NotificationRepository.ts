import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { Database } from "./Database.js";

export type NotificationType = "BUDGET_THRESHOLD" | "EXPENSE_RECORDED" | "EXPENSE_DISPUTED";
export interface NotificationRecord {
  id: number;
  type: NotificationType;
  projectId: number;
  projectName: string;
  phaseId: number | null;
  phaseName: string | null;
  expenseId: number | null;
  percent: 80 | 100 | null;
  createdAt: string;
  readAt: string | null;
}

interface NotificationRow extends RowDataPacket {
  id: number;
  type: NotificationType;
  project_id: number;
  project_name: string;
  phase_id: number | null;
  phase_name: string | null;
  expense_id: number | null;
  percent: 80 | 100 | null;
  created_at: Date;
  read_at: Date | null;
}

export class NotificationRepository {
  public async findPhaseForExpense(expenseId: number): Promise<Array<{ phaseId: number }>> {
    const [rows] = await Database.getPool().execute<(RowDataPacket & { phase_id: number })[]>(
      "SELECT phase_id FROM expenses WHERE id = ? LIMIT 1", [expenseId],
    );
    return rows.map((row) => ({ phaseId: row.phase_id }));
  }

  public async createForPhaseRoles(
    phaseId: number,
    roles: readonly string[],
    type: NotificationType,
    percent: 80 | 100 | null = null,
    expenseId: number | null = null,
  ): Promise<void> {
    const placeholders = roles.map(() => "?").join(", ");
    await Database.getPool().execute<ResultSetHeader>(
      `INSERT INTO notifications (user_id, project_id, phase_id, expense_id, type, percent)
       SELECT DISTINCT pm.user_id, p.project_id, p.id, ?, ?, ?
       FROM phases p JOIN project_members pm ON pm.project_id = p.project_id
       WHERE p.id = ? AND pm.status = 'ACTIVE' AND pm.role IN (${placeholders})`,
      [expenseId, type, percent, phaseId, ...roles],
    );
  }

  public async listForUser(userId: number): Promise<NotificationRecord[]> {
    const [rows] = await Database.getPool().execute<NotificationRow[]>(
      `SELECT n.id, n.type, n.project_id, p.name AS project_name, n.phase_id, ph.name AS phase_name,
              n.expense_id, n.percent, n.created_at, n.read_at
       FROM notifications n JOIN projects p ON p.id = n.project_id
       LEFT JOIN phases ph ON ph.id = n.phase_id
       WHERE n.user_id = ? ORDER BY n.created_at DESC, n.id DESC LIMIT 30`,
      [userId],
    );
    return rows.map((row) => ({
      id: row.id, type: row.type, projectId: row.project_id, projectName: row.project_name,
      phaseId: row.phase_id, phaseName: row.phase_name, expenseId: row.expense_id,
      percent: row.percent, createdAt: row.created_at.toISOString(), readAt: row.read_at?.toISOString() ?? null,
    }));
  }

  public async unreadCount(userId: number): Promise<number> {
    const [rows] = await Database.getPool().execute<(RowDataPacket & { count: number })[]>(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL", [userId],
    );
    return Number(rows[0]?.count ?? 0);
  }

  public async markRead(userId: number, notificationId: number): Promise<void> {
    await Database.getPool().execute<ResultSetHeader>(
      "UPDATE notifications SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP) WHERE id = ? AND user_id = ?",
      [notificationId, userId],
    );
  }
}
