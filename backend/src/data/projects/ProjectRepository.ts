import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { ProjectRecord } from "./ProjectRecord.js";

interface ProjectRow extends RowDataPacket {
  id: number;
  name: string;
  address: string;
  municipality: string;
  start_date: string;
  planned_end_date: string;
}

const PROJECT_COLUMNS =
  "id, name, address, municipality, " +
  "DATE_FORMAT(start_date, '%Y-%m-%d') AS start_date, " +
  "DATE_FORMAT(planned_end_date, '%Y-%m-%d') AS planned_end_date";

const PROJECT_COLUMNS_WITH_ALIAS =
  "p.id, p.name, p.address, p.municipality, " +
  "DATE_FORMAT(p.start_date, '%Y-%m-%d') AS start_date, " +
  "DATE_FORMAT(p.planned_end_date, '%Y-%m-%d') AS planned_end_date";

/** Reads and writes projects and returns dates as ISO text. */
export class ProjectRepository {
  public async insert(project: Omit<ProjectRecord, "id">): Promise<ProjectRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO projects (name, address, municipality, start_date, planned_end_date) VALUES (?, ?, ?, ?, ?)",
      [project.name, project.address, project.municipality, project.startDate, project.plannedEndDate],
    );
    return { id: result.insertId, ...project };
  }

  public async findById(projectId: number): Promise<ProjectRecord | null> {
    const [rows] = await Database.getPool().execute<ProjectRow[]>(
      `SELECT ${PROJECT_COLUMNS} FROM projects WHERE id = ? LIMIT 1`,
      [projectId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async findByUser(userId: number): Promise<ProjectRecord[]> {
    const [rows] = await Database.getPool().execute<ProjectRow[]>(
      `SELECT ${PROJECT_COLUMNS_WITH_ALIAS}
       FROM projects p
       INNER JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = ? AND pm.status = 'ACTIVE'
       ORDER BY p.id DESC`,
      [userId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  private toRecord(row: ProjectRow): ProjectRecord {
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      municipality: row.municipality,
      startDate: row.start_date,
      plannedEndDate: row.planned_end_date,
    };
  }
}
