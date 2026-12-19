import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";

export interface DashboardProjectRow {
  id: number; name: string; address: string; municipality: string; description: string; status: string;
  startDate: string; plannedEndDate: string; progress: number; lastOpenedAt: string | null; updatedAt: string;
  progressChange: number | null;
}
export interface DashboardPhaseRow {
  id: number; name: string; order: number; status: string; plannedStart: string; plannedEnd: string;
  total: number; done: number; open: number; overdue: number; progress: number;
}
export interface DashboardTaskRow {
  id: number; phaseId: number; phaseName: string; title: string; description: string; deadline: string;
  status: string; type: string; assigneeId: number | null; assigneeName: string | null; overdue: boolean;
}
export interface DashboardMemberRow { id: number; userId: number; name: string; role: string; status: string }
export interface DashboardPhotoRow { id: number; title: string; uploadedAt: string; contentUrl: string }
export interface DashboardActivityRow { id: number; type: string; phaseName: string | null; createdAt: string }
export interface DashboardProjectData {
  project: DashboardProjectRow & { role: string; coverPhoto: DashboardPhotoRow | null };
  phases: DashboardPhaseRow[];
  tasks: DashboardTaskRow[];
  members: DashboardMemberRow[];
  budget: { planned: number; spent: number; remaining: number } | null;
  photos: DashboardPhotoRow[];
  activity: DashboardActivityRow[];
}

interface ProjectRow extends RowDataPacket {
  id: number; name: string; address: string; municipality: string; description: string; status: string; role: string; member_id: number;
  start_date: string; planned_end_date: string; progress: number; last_opened_at: string | null; updated_at: string;
  previous_progress: number | null;
  cover_document_id: number | null; cover_title: string | null; cover_uploaded_at: string | null;
}
interface PhaseSqlRow extends RowDataPacket {
  id: number; name: string; sort_order: number; status: string; planned_start: string; planned_end: string;
  total: number; done: number; open: number; overdue: number; progress: number;
}
interface TaskSqlRow extends RowDataPacket {
  id: number; phase_id: number; phase_name: string; title: string; description: string; deadline: string;
  status: string; type: string; assignee_id: number | null; company_member_id: number | null; assignee_name: string | null; overdue: number;
}
interface MemberSqlRow extends RowDataPacket { id: number; user_id: number; name: string; role: string; status: string; company_member_id: number | null }
interface PhotoSqlRow extends RowDataPacket { id: number; original_name: string; uploaded_at: string }
interface ActivitySqlRow extends RowDataPacket { id: number; type: string; phase_name: string | null; created_at: string }
interface BudgetSqlRow extends RowDataPacket { planned: number; spent: number }
interface PreferenceSqlRow extends RowDataPacket { selected_project_id: number | null }

const PHOTO_URL = (id: number) => `/budget/documents/${id}/content`;

/** Read model queries use a fixed number of SQL round trips and check active membership in SQL. */
export class TaskDashboardRepository {
  public async listAccessibleProjects(userId: number): Promise<DashboardProjectRow[]> {
    const [rows] = await Database.getPool().execute<ProjectRow[]>(
      `SELECT p.id, p.name, p.address, p.municipality,
              COALESCE(m.description, '') AS description, COALESCE(m.status, 'ACTIVE') AS status,
              DATE_FORMAT(p.start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(p.planned_end_date, '%Y-%m-%d') AS planned_end_date,
              COALESCE(progress.progress, 0) AS progress,
              DATE_FORMAT(rec.last_opened_at, '%Y-%m-%dT%H:%i:%sZ') AS last_opened_at,
              DATE_FORMAT(CONVERT_TZ(COALESCE(m.updated_at, p.updated_at), @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS updated_at,
              previous_progress.progress_percent AS previous_progress,
              pm.role, m.cover_document_id, NULL AS cover_title, NULL AS cover_uploaded_at
       FROM projects p
       JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ? AND pm.status = 'ACTIVE'
       LEFT JOIN project_dashboard_metadata m ON m.project_id = p.id
       LEFT JOIN user_project_dashboard_recents rec ON rec.project_id = p.id AND rec.user_id = ?
       LEFT JOIN project_dashboard_progress_snapshots previous_progress
         ON previous_progress.project_id = p.id
        AND previous_progress.snapshot_month = DATE_SUB(DATE_FORMAT(UTC_DATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
       LEFT JOIN (
         SELECT phase_stats.project_id,
                ROUND(AVG(CASE WHEN phase_stats.status = 'APPROVED' THEN 100
                               WHEN phase_stats.total > 0 THEN phase_stats.done * 100 / phase_stats.total
                               ELSE 0 END)) AS progress
         FROM (
           SELECT ph.project_id, ph.id, ph.status, COUNT(t.id) AS total,
                  SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END) AS done
           FROM phases ph LEFT JOIN tasks t ON t.phase_id = ph.id
           GROUP BY ph.project_id, ph.id, ph.status
         ) phase_stats GROUP BY phase_stats.project_id
       ) progress ON progress.project_id = p.id
       ORDER BY rec.last_opened_at DESC, COALESCE(m.updated_at, p.start_date) DESC, p.id DESC`,
      [userId, userId],
    );
    return rows.map((row) => this.toProject(row));
  }

  public async findSelectedProject(userId: number): Promise<number | null> {
    const [rows] = await Database.getPool().execute<PreferenceSqlRow[]>(
      "SELECT selected_project_id FROM user_project_dashboard_preferences WHERE user_id = ? LIMIT 1", [userId],
    );
    return rows[0]?.selected_project_id ?? null;
  }

  public async getProject(userId: number, projectId: number): Promise<DashboardProjectData | null> {
    const [projectRows] = await Database.getPool().execute<ProjectRow[]>(
      `SELECT p.id, p.name, p.address, p.municipality, COALESCE(m.description, '') AS description,
              COALESCE(m.status, 'ACTIVE') AS status, pm.role, pm.id AS member_id,
              DATE_FORMAT(p.start_date, '%Y-%m-%d') AS start_date,
              DATE_FORMAT(p.planned_end_date, '%Y-%m-%d') AS planned_end_date,
              COALESCE(progress.progress, 0) AS progress,
              DATE_FORMAT(rec.last_opened_at, '%Y-%m-%dT%H:%i:%sZ') AS last_opened_at,
              DATE_FORMAT(CONVERT_TZ(COALESCE(m.updated_at, p.updated_at), @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS updated_at,
              previous_progress.progress_percent AS previous_progress,
              m.cover_document_id, cover.original_name AS cover_title,
              DATE_FORMAT(CONVERT_TZ(cover.uploaded_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS cover_uploaded_at
       FROM projects p
       JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ? AND pm.status = 'ACTIVE'
       LEFT JOIN project_dashboard_metadata m ON m.project_id = p.id
       LEFT JOIN documents cover ON cover.id = m.cover_document_id AND cover.project_id = p.id AND cover.category = 'PHOTO'
       LEFT JOIN user_project_dashboard_recents rec ON rec.project_id = p.id AND rec.user_id = ?
       LEFT JOIN project_dashboard_progress_snapshots previous_progress
         ON previous_progress.project_id = p.id
        AND previous_progress.snapshot_month = DATE_SUB(DATE_FORMAT(UTC_DATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
       LEFT JOIN (
         SELECT phase_stats.project_id,
                ROUND(AVG(CASE WHEN phase_stats.status = 'APPROVED' THEN 100
                               WHEN phase_stats.total > 0 THEN phase_stats.done * 100 / phase_stats.total
                               ELSE 0 END)) AS progress
         FROM (
           SELECT ph.project_id, ph.id, ph.status, COUNT(t.id) AS total,
                  SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END) AS done
           FROM phases ph LEFT JOIN tasks t ON t.phase_id = ph.id
           GROUP BY ph.project_id, ph.id, ph.status
         ) phase_stats GROUP BY phase_stats.project_id
       ) progress ON progress.project_id = p.id
       WHERE p.id = ? LIMIT 1`, [userId, userId, projectId],
    );
    const row = projectRows[0];
    if (!row) return null;

    const [phaseRows, taskRows, memberRows, budgetRows, photoRows, activityRows] = await Promise.all([
      Database.getPool().execute<PhaseSqlRow[]>(
        `SELECT ph.id, ph.name, ph.sort_order, ph.status,
                DATE_FORMAT(ph.planned_start, '%Y-%m-%d') AS planned_start,
                DATE_FORMAT(ph.planned_end, '%Y-%m-%d') AS planned_end,
                COUNT(t.id) AS total, SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END) AS done,
                SUM(CASE WHEN t.status <> 'DONE' THEN 1 ELSE 0 END) AS open,
                SUM(CASE WHEN t.status <> 'DONE' AND t.deadline < UTC_DATE() THEN 1 ELSE 0 END) AS overdue,
                CASE WHEN ph.status = 'APPROVED' THEN 100
                     WHEN COUNT(t.id) > 0 THEN ROUND(SUM(CASE WHEN t.status = 'DONE' THEN 1 ELSE 0 END) * 100 / COUNT(t.id))
                     ELSE 0 END AS progress
         FROM phases ph LEFT JOIN tasks t ON t.phase_id = ph.id
         WHERE ph.project_id = ? GROUP BY ph.id, ph.name, ph.sort_order, ph.status, ph.planned_start, ph.planned_end
         ORDER BY ph.sort_order, ph.id`, [projectId],
      ),
      Database.getPool().execute<TaskSqlRow[]>(
         `SELECT t.id, t.phase_id, ph.name AS phase_name, t.title, t.description,
                DATE_FORMAT(t.deadline, '%Y-%m-%d') AS deadline, t.status, t.type,
                t.assignee_id, t.company_member_id, u.name AS assignee_name,
                (t.status <> 'DONE' AND t.deadline < UTC_DATE()) AS overdue
         FROM tasks t JOIN phases ph ON ph.id = t.phase_id
         LEFT JOIN users u ON u.id = t.assignee_id
         WHERE ph.project_id = ? ORDER BY t.deadline, t.id`, [projectId],
      ),
      Database.getPool().execute<MemberSqlRow[]>(
         `SELECT pm.id, pm.user_id, u.name, pm.role, pm.status, pm.company_member_id
         FROM project_members pm JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ? AND pm.status = 'ACTIVE' ORDER BY pm.id`, [projectId],
      ),
      Database.getPool().execute<BudgetSqlRow[]>(
        `SELECT COALESCE(SUM(pb.planned_amount_cents), 0) AS planned,
                COALESCE(SUM(expense_totals.spent), 0) AS spent
         FROM phases ph LEFT JOIN phase_budgets pb ON pb.phase_id = ph.id
         LEFT JOIN (SELECT phase_id, SUM(amount_cents) AS spent FROM expenses GROUP BY phase_id) expense_totals ON expense_totals.phase_id = ph.id
         WHERE ph.project_id = ?`, [projectId],
      ),
      Database.getPool().execute<PhotoSqlRow[]>(
        `SELECT id, original_name, DATE_FORMAT(CONVERT_TZ(uploaded_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS uploaded_at
         FROM documents WHERE project_id = ? AND category = 'PHOTO' ORDER BY uploaded_at DESC, id DESC LIMIT 3`, [projectId],
      ),
      Database.getPool().execute<ActivitySqlRow[]>(
        `SELECT n.id, n.type, ph.name AS phase_name, DATE_FORMAT(CONVERT_TZ(n.created_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS created_at
         FROM notifications n LEFT JOIN phases ph ON ph.id = n.phase_id
         WHERE n.project_id = ? AND n.user_id = ? GROUP BY n.id, n.type, ph.name, n.created_at
         ORDER BY n.created_at DESC, n.id DESC LIMIT 5`, [projectId, userId],
      ),
    ]);

    const phases = phaseRows[0].map((phase) => ({ id: phase.id, name: phase.name, order: phase.sort_order, status: phase.status, plannedStart: phase.planned_start, plannedEnd: phase.planned_end, total: Number(phase.total), done: Number(phase.done), open: Number(phase.open), overdue: Number(phase.overdue), progress: Number(phase.progress) }));
    const scopedMembers = memberRows[0].filter((member) => row.role === "OWNER" || row.role === "ARCHITECT"
      || (row.role === "COMPANY" && (member.id === row.member_id || member.company_member_id === row.member_id))
      || (row.role === "WORKER" && (member.user_id === userId || member.id === memberRows[0].find((candidate) => candidate.user_id === userId)?.company_member_id)));
    const scopedTaskRows = taskRows[0].filter((task) => row.role === "OWNER" || row.role === "ARCHITECT"
      || (row.role === "COMPANY" && (task.company_member_id === row.member_id || (task.type === "CORRECTION" && task.company_member_id === null)))
      || (row.role === "WORKER" && task.assignee_id === userId));
    const budgetTotals = budgetRows[0][0] ?? { planned: 0, spent: 0 };
    const budget = ["OWNER", "COMPANY"].includes(row.role) ? { planned: Number(budgetTotals.planned), spent: Number(budgetTotals.spent), remaining: Number(budgetTotals.planned) - Number(budgetTotals.spent) } : null;
    const photos = photoRows[0].map((photo) => ({ id: photo.id, title: photo.original_name, uploadedAt: photo.uploaded_at, contentUrl: PHOTO_URL(photo.id) }));
    const coverPhoto = row.cover_document_id && row.cover_title && row.cover_uploaded_at
      ? { id: row.cover_document_id, title: row.cover_title, uploadedAt: row.cover_uploaded_at, contentUrl: PHOTO_URL(row.cover_document_id) }
      : null;

    return {
      project: { ...this.toProject(row), role: row.role, coverPhoto },
      phases,
      tasks: scopedTaskRows.map((task) => ({ id: task.id, phaseId: task.phase_id, phaseName: task.phase_name, title: task.title, description: task.description, deadline: task.deadline, status: task.status, type: task.type, assigneeId: task.assignee_id, assigneeName: task.assignee_name, overdue: Boolean(task.overdue) })),
      members: scopedMembers.map((member) => ({ id: member.id, userId: member.user_id, name: member.name, role: member.role, status: member.status })),
      budget,
      photos,
      activity: activityRows[0].map((entry) => ({ id: entry.id, type: entry.type, phaseName: entry.phase_name, createdAt: entry.created_at })),
    };
  }

  public async saveSelection(userId: number, projectId: number): Promise<boolean> {
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT p.id FROM projects p JOIN project_members pm ON pm.project_id = p.id WHERE p.id = ? AND pm.user_id = ? AND pm.status = 'ACTIVE' LIMIT 1 FOR UPDATE",
        [projectId, userId],
      );
      if (!rows.length) { await connection.rollback(); return false; }
      await connection.execute<ResultSetHeader>(
        `INSERT INTO user_project_dashboard_preferences (user_id, selected_project_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE selected_project_id = VALUES(selected_project_id)`, [userId, projectId],
      );
      await connection.execute<ResultSetHeader>(
        `INSERT INTO user_project_dashboard_recents (user_id, project_id, last_opened_at) VALUES (?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE last_opened_at = UTC_TIMESTAMP()`, [userId, projectId],
      );
      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
  }

  public async saveMonthlyProgress(projectId: number, progress: number): Promise<number | null> {
    const [rows] = await Database.getPool().execute<(RowDataPacket & { progress_percent: number })[]>(
      `SELECT progress_percent FROM project_dashboard_progress_snapshots
       WHERE project_id = ? AND snapshot_month = DATE_SUB(DATE_FORMAT(UTC_DATE(), '%Y-%m-01'), INTERVAL 1 MONTH) LIMIT 1`, [projectId],
    );
    await Database.getPool().execute<ResultSetHeader>(
      `INSERT INTO project_dashboard_progress_snapshots (project_id, snapshot_month, progress_percent)
       VALUES (?, DATE_FORMAT(UTC_DATE(), '%Y-%m-01'), ?)
       ON DUPLICATE KEY UPDATE progress_percent = VALUES(progress_percent)`, [projectId, progress],
    );
    return rows[0] ? Number(rows[0].progress_percent) : null;
  }

  private toProject(row: ProjectRow): DashboardProjectRow {
    return { id: row.id, name: row.name, address: row.address, municipality: row.municipality, description: row.description, status: row.status, startDate: row.start_date, plannedEndDate: row.planned_end_date, progress: Number(row.progress), lastOpenedAt: row.last_opened_at, updatedAt: row.updated_at, progressChange: row.previous_progress === null ? null : Number(row.progress) - Number(row.previous_progress) };
  }
}
