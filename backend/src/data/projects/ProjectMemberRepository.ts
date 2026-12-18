import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { ProjectMemberRecord } from "./ProjectMemberRecord.js";

interface ProjectMemberRow extends RowDataPacket {
  id: number;
  project_id: number;
  user_id: number;
  user_name: string;
  role: string;
  status: string;
  joined_at: string;
}

const MEMBER_COLUMNS =
  "pm.id, pm.project_id, pm.user_id, u.name AS user_name, pm.role, pm.status, " +
  "DATE_FORMAT(pm.joined_at, '%Y-%m-%dT%H:%i:%sZ') AS joined_at";

/** Persists project memberships and conditional membership state changes. */
export class ProjectMemberRepository {
  public async insert(member: Omit<ProjectMemberRecord, "id" | "joinedAt" | "userName">): Promise<ProjectMemberRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO project_members (project_id, user_id, role, status) VALUES (?, ?, ?, ?)",
      [member.projectId, member.userId, member.role, member.status],
    );
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id WHERE pm.id = ? LIMIT 1`,
      [result.insertId],
    );
    return this.toRecord(rows[0]);
  }

  public async findByProject(projectId: number): Promise<ProjectMemberRecord[]> {
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ? ORDER BY pm.id`,
      [projectId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  public async findActiveByUserAndProject(projectId: number, userId: number): Promise<ProjectMemberRecord | null> {
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ? AND pm.user_id = ? AND pm.status = 'ACTIVE' LIMIT 1`,
      [projectId, userId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async findByIdAndProject(memberId: number, projectId: number): Promise<ProjectMemberRecord | null> {
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm
       INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.id = ? AND pm.project_id = ? LIMIT 1`,
      [memberId, projectId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async updateStatus(memberId: number, from: string, to: string): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "UPDATE project_members SET status = ? WHERE id = ? AND status = ?",
      [to, memberId, from],
    );
    return result.affectedRows === 1;
  }

  private toRecord(row: ProjectMemberRow): ProjectMemberRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      userId: row.user_id,
      userName: row.user_name,
      role: row.role,
      status: row.status,
      joinedAt: row.joined_at,
    };
  }
}
