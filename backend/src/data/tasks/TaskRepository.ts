import type { ResultSetHeader, RowDataPacket } from "mysql2/promise"; // Importon varësinë që përdor ky skedar.
import { Database } from "../shared/Database.js"; // Importon varësinë që përdor ky skedar.
import type { TaskRecord } from "./TaskRecord.js"; // Importon varësinë që përdor ky skedar.

interface TaskRow extends RowDataPacket { // Kryen pjesën përkatëse të logjikës së modulit.
  id: number; phase_id: number; title: string; description: string; deadline: string; // Vendos vlerën e fushës përkatëse.
  status: TaskRecord["status"]; type: TaskRecord["type"]; assignee_id: number | null; company_member_id: number | null;
  correction_comment: string | null; // Vendos vlerën e fushës përkatëse.
} // Mbyll bllokun e hapur më sipër.
interface PhotoRow extends RowDataPacket { task_id: number; photo_id: number } // Kryen pjesën përkatëse të logjikës së modulit.
interface PhaseRow extends RowDataPacket { project_id: number; status: string } // Kryen pjesën përkatëse të logjikës së modulit.

const COLUMNS = "id, phase_id, title, description, DATE_FORMAT(deadline, '%Y-%m-%d') AS deadline, status, type, assignee_id, company_member_id, correction_comment"; // Përgatit vlerën që përdoret në logjikën pasuese.

/** Persistence for C-owned task tables. Reads phase ownership/status only as allowed by DDD Â§2.1. */
export class TaskRepository { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public async findPhase(phaseId: number): Promise<{ projectId: number; status: string } | null> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const [rows] = await Database.getPool().execute<PhaseRow[]>("SELECT project_id, status FROM phases WHERE id = ? LIMIT 1", [phaseId]); // Përgatit vlerën që përdoret në logjikën pasuese.
    return rows[0] ? { projectId: rows[0].project_id, status: rows[0].status } : null; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async insert(task: Omit<TaskRecord, "id">): Promise<TaskRecord> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const connection = await Database.getPool().getConnection(); // Përgatit vlerën që përdoret në logjikën pasuese.
    try { // Nis bllokun që mbron veprimin me databazën.
      await connection.beginTransaction(); // Pret përfundimin e veprimit asinkron.
      const [result] = await connection.execute<ResultSetHeader>( // Përgatit vlerën që përdoret në logjikën pasuese.
        "INSERT INTO tasks (phase_id, title, description, deadline, status, type, assignee_id, company_member_id, correction_comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", // Kryen pjesën përkatëse të logjikës së modulit.
        [task.phaseId, task.title, task.description, task.deadline, task.status, task.type, task.assigneeId, task.companyMemberId, task.correctionComment], // Kryen pjesën përkatëse të logjikës së modulit.
      ); // Kryen pjesën përkatëse të logjikës së modulit.
      if (task.photoIds.length) await connection.query("INSERT INTO task_photos (task_id, photo_id) VALUES ?", [task.photoIds.map((photoId) => [result.insertId, photoId])]); // Kontrollon kushtin para se të vazhdojë.
      await connection.commit(); // Pret përfundimin e veprimit asinkron.
      return { id: result.insertId, ...task }; // Kthen rezultatin e operacionit.
    } catch (error) { await connection.rollback(); throw error; } // Mbyll bllokun e hapur më sipër.
    finally { connection.release(); } // Liron burimet pavarësisht rezultatit.
  } // Mbyll bllokun e hapur më sipër.

  public async findById(taskId: number): Promise<TaskRecord | null> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE id = ? LIMIT 1`, [taskId]); // Përgatit vlerën që përdoret në logjikën pasuese.
    return rows[0] ? (await this.withPhotos([rows[0]]))[0] : null; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async findByAssignee(workerId: number): Promise<TaskRecord[]> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE assignee_id = ? ORDER BY deadline, id`, [workerId]); // Përgatit vlerën që përdoret në logjikën pasuese.
    return this.withPhotos(rows); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async findByPhase(phaseId: number): Promise<TaskRecord[]> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const [rows] = await Database.getPool().execute<TaskRow[]>(`SELECT ${COLUMNS} FROM tasks WHERE phase_id = ? ORDER BY deadline, id`, [phaseId]); // Përgatit vlerën që përdoret në logjikën pasuese.
    return this.withPhotos(rows); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async update(task: TaskRecord): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const connection = await Database.getPool().getConnection(); // Përgatit vlerën që përdoret në logjikën pasuese.
    try { // Nis bllokun që mbron veprimin me databazën.
      await connection.beginTransaction(); // Pret përfundimin e veprimit asinkron.
      const [result] = await connection.execute<ResultSetHeader>( // Përgatit vlerën që përdoret në logjikën pasuese.
        "UPDATE tasks SET status = ?, assignee_id = ?, company_member_id = ? WHERE id = ?", // Kryen pjesën përkatëse të logjikës së modulit.
        [task.status, task.assigneeId, task.companyMemberId, task.id], // Kryen pjesën përkatëse të logjikës së modulit.
      ); // Kryen pjesën përkatëse të logjikës së modulit.
      if (result.affectedRows !== 1) throw new Error("Task changed before it could be saved."); // Kontrollon kushtin para se të vazhdojë.
      await connection.execute("DELETE FROM task_photos WHERE task_id = ?", [task.id]); // Pret përfundimin e veprimit asinkron.
      if (task.photoIds.length) await connection.query("INSERT INTO task_photos (task_id, photo_id) VALUES ?", [task.photoIds.map((photoId) => [task.id, photoId])]); // Kontrollon kushtin para se të vazhdojë.
      await connection.commit(); // Pret përfundimin e veprimit asinkron.
    } catch (error) { await connection.rollback(); throw error; } // Mbyll bllokun e hapur më sipër.
    finally { connection.release(); } // Liron burimet pavarësisht rezultatit.
  } // Mbyll bllokun e hapur më sipër.

  public async markPhaseApproved(phaseId: number): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    await Database.getPool().execute("INSERT IGNORE INTO task_phase_closures (phase_id) VALUES (?)", [phaseId]); // Pret përfundimin e veprimit asinkron.
  } // Mbyll bllokun e hapur më sipër.

  public async isPhaseApproved(phaseId: number): Promise<boolean> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const [rows] = await Database.getPool().execute<RowDataPacket[]>("SELECT phase_id FROM task_phase_closures WHERE phase_id = ? LIMIT 1", [phaseId]); // Përgatit vlerën që përdoret në logjikën pasuese.
    return rows.length > 0; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async unassignWorkerTasks(projectId: number, workerId: number): Promise<void> {
    await Database.getPool().execute(
      `UPDATE tasks t INNER JOIN phases ph ON ph.id = t.phase_id
       SET t.assignee_id = NULL
       WHERE ph.project_id = ? AND t.assignee_id = ?`, [projectId, workerId],
    );
  }

  public async unassignWorkerTasksOutsideCompany(projectId: number, workerId: number, companyMemberId: number): Promise<void> {
    await Database.getPool().execute(
      `UPDATE tasks t INNER JOIN phases ph ON ph.id = t.phase_id
       SET t.assignee_id = NULL
       WHERE ph.project_id = ? AND t.assignee_id = ? AND (t.company_member_id IS NULL OR t.company_member_id <> ?)`,
      [projectId, workerId, companyMemberId],
    );
  }

  private async withPhotos(rows: TaskRow[]): Promise<TaskRecord[]> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    if (!rows.length) return []; // Kontrollon kushtin para se të vazhdojë.
    const ids = rows.map((row) => row.id); // Përgatit vlerën që përdoret në logjikën pasuese.
    const [photos] = await Database.getPool().query<PhotoRow[]>("SELECT task_id, photo_id FROM task_photos WHERE task_id IN (?) ORDER BY photo_id", [ids]); // Përgatit vlerën që përdoret në logjikën pasuese.
    const byTask = new Map<number, number[]>(); // Përgatit vlerën që përdoret në logjikën pasuese.
    for (const photo of photos) byTask.set(photo.task_id, [...(byTask.get(photo.task_id) ?? []), photo.photo_id]); // Kryen pjesën përkatëse të logjikës së modulit.
    return rows.map((row) => ({ id: row.id, phaseId: row.phase_id, title: row.title, description: row.description, deadline: row.deadline, status: row.status, type: row.type, assigneeId: row.assignee_id, companyMemberId: row.company_member_id, correctionComment: row.correction_comment, photoIds: byTask.get(row.id) ?? [] })); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.
} // Mbyll bllokun e hapur më sipër.
