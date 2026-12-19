import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { ProjectMemberRecord } from "./ProjectMemberRecord.js";

interface ProjectMemberRow extends RowDataPacket {
  id: number;
  project_id: number;
  user_id: number;
  user_name: string;
  company_member_id: number | null;
  role: string;
  status: string;
  joined_at: string;
}

const MEMBER_COLUMNS =
  "pm.id, pm.project_id, pm.user_id, u.name AS user_name, pm.role, pm.status, pm.company_member_id, " +
  // joined_at is filled with the server's local time, so it is converted to UTC before the 'Z' label.
  "DATE_FORMAT(CONVERT_TZ(pm.joined_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS joined_at";

/** Persists project memberships and conditional membership state changes. */
export class ProjectMemberRepository {
  public async insert(member: Omit<ProjectMemberRecord, "id" | "joinedAt" | "userName">): Promise<ProjectMemberRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO project_members (project_id, user_id, role, status, company_member_id) VALUES (?, ?, ?, ?, ?)",
      [member.projectId, member.userId, member.role, member.status, member.companyMemberId],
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

  public async findByProjectAndId(projectId: number, memberId: number): Promise<ProjectMemberRecord | null> {
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ? AND pm.id = ? LIMIT 1`, [projectId, memberId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async findByUser(userId: number): Promise<ProjectMemberRecord[]> {
    const [rows] = await Database.getPool().execute<ProjectMemberRow[]>(
      `SELECT ${MEMBER_COLUMNS} FROM project_members pm INNER JOIN users u ON u.id = pm.user_id
       WHERE pm.user_id = ? ORDER BY pm.project_id, pm.id`, [userId],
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

  public async assignWorkerToCompany(workerMemberId: number, companyMemberId: number): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      `UPDATE project_members worker
       JOIN project_members company ON company.id = ? AND company.project_id = worker.project_id
       SET worker.company_member_id = company.id
       WHERE worker.id = ? AND worker.role = 'WORKER' AND worker.status = 'ACTIVE'
         AND company.role = 'COMPANY' AND company.status = 'ACTIVE'`,
      [companyMemberId, workerMemberId],
    );
    return result.affectedRows === 1;
  }

  private toRecord(row: ProjectMemberRow): ProjectMemberRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      userId: row.user_id,
      userName: row.user_name,
      companyMemberId: row.company_member_id,
      role: row.role,
      status: row.status,
      joinedAt: row.joined_at,
    };
  }
}
