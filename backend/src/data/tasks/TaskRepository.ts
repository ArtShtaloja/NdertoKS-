import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { TaskRecord } from "./TaskRecord.js";

interface TaskRow extends RowDataPacket {
  id: number; phase_id: number; title: string; description: string; deadline: string;
  status: TaskRecord["status"]; type: TaskRecord["type"]; assignee_id: number | null;
  correction_comment: string | null;
}
interface PhotoRow extends RowDataPacket { task_id: number; photo_id: number }
interface PhaseRow extends RowDataPacket { project_id: number; status: string }

const COLUMNS = "id, phase_id, title, description, DATE_FORMAT(deadline, '%Y-%m-%d') AS deadline, status, type, assignee_id, correction_comment";

/** Persistence for C-owned task tables. Reads phase ownership/status only as allowed by DDD §2.1. */
export class TaskRepository {
  public async findPhase(phaseId: number): Promise<{ projectId: number; status: string } | null> {
    const [rows] = await Database.getPool().execute<PhaseRow[]>("SELECT project_id, status FROM phases WHERE id = ? LIMIT 1", [phaseId]);
    return rows[0] ? { projectId: rows[0].project_id, status: rows[0].status } : null;
  }

  public async insert(task: Omit<TaskRecord, "id">): Promise<TaskRecord> {
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        "INSERT INTO tasks (phase_id, title, description, deadline, status, type, assignee_id, correction_comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [task.phaseId, task.title, task.description, task.deadline, task.status, task.type, task.assigneeId, task.correctionComment],
      );
      if (task.photoIds.length) await connection.query("INSERT INTO task_photos (task_id, photo_id) VALUES ?", [task.photoIds.map((photoId) => [result.insertId, photoId])]);
      await connection.commit();
      return { id: result.insertId, ...task };
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
  }

  public async findById(taskId: number): Promise<TaskRecord | null> {
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE id = ? LIMIT 1`, [taskId]);
    return rows[0] ? (await this.withPhotos([rows[0]]))[0] : null;
  }

  public async findByAssignee(workerId: number): Promise<TaskRecord[]> {
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE assignee_id = ? ORDER BY deadline, id`, [workerId]);
    return this.withPhotos(rows);
  }

  public async findByPhase(phaseId: number): Promise<TaskRecord[]> {
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE phase_id = ? ORDER BY deadline, id`, [phaseId]);
    return this.withPhotos(rows);
  }

  public async update(task: TaskRecord): Promise<void> {
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        "UPDATE tasks SET status = ?, assignee_id = ? WHERE id = ?",
        [task.status, task.assigneeId, task.id],
      );
      if (result.affectedRows !== 1) throw new Error("Task changed before it could be saved.");
      await connection.execute("DELETE FROM task_photos WHERE task_id = ?", [task.id]);
      if (task.photoIds.length) await connection.query("INSERT INTO task_photos (task_id, photo_id) VALUES ?", [task.photoIds.map((photoId) => [task.id, photoId])]);
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
  }

  public async markPhaseApproved(phaseId: number): Promise<void> {
    await Database.getPool().execute("INSERT IGNORE INTO task_phase_closures (phase_id) VALUES (?)", [phaseId]);
  }

  public async isPhaseApproved(phaseId: number): Promise<boolean> {
    const [rows] = await Database.getPool().execute<RowDataPacket[]>("SELECT phase_id FROM task_phase_closures WHERE phase_id = ? LIMIT 1", [phaseId]);
    return rows.length > 0;
  }

  private async withPhotos(rows: TaskRow[]): Promise<TaskRecord[]> {
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const [photos] = await Database.getPool().query<PhotoRow[]>("SELECT task_id, photo_id FROM task_photos WHERE task_id IN (?) ORDER BY photo_id", [ids]);
    const byTask = new Map<number, number[]>();
    for (const photo of photos) byTask.set(photo.task_id, [...(byTask.get(photo.task_id) ?? []), photo.photo_id]);
    return rows.map((row) => ({ id: row.id, phaseId: row.phase_id, title: row.title, description: row.description, deadline: row.deadline, status: row.status, type: row.type, assigneeId: row.assignee_id, correctionComment: row.correction_comment, photoIds: byTask.get(row.id) ?? [] }));
  }
}
