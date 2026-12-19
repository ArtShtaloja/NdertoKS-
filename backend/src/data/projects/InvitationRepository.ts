import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Database } from "../shared/Database.js";
import type { InvitationRecord } from "./InvitationRecord.js";
import type { ProjectMemberRecord } from "./ProjectMemberRecord.js";

interface InvitationRow extends RowDataPacket {
  id: number;
  project_id: number;
  invitee_id: number;
  role: string;
  company_member_id: number | null;
  status: string;
  created_at: string;
  accepted_at: string | null;
}

interface UserIdRow extends RowDataPacket {
  id: number;
}

const INVITATION_COLUMNS =
  "id, project_id, invitee_id, role, status, company_member_id, " +
  // created_at is filled with the server's local time, so it is converted to UTC before the 'Z' label.
  "DATE_FORMAT(CONVERT_TZ(created_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS created_at, " +
  "DATE_FORMAT(accepted_at, '%Y-%m-%dT%H:%i:%sZ') AS accepted_at";

/** Persists invitations and atomically converts a pending invitation to active membership. */
export class InvitationRepository {
  public async insert(invitation: Omit<InvitationRecord, "id" | "createdAt" | "acceptedAt">): Promise<InvitationRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO project_invitations (project_id, invitee_id, role, status, company_member_id) VALUES (?, ?, ?, ?, ?)",
      [invitation.projectId, invitation.inviteeId, invitation.role, invitation.status, invitation.companyMemberId],
    );
    const record = await this.findById(result.insertId);
    if (!record) throw new Error("The invitation was not available after it was created.");
    return record;
  }

  public async findById(invitationId: number): Promise<InvitationRecord | null> {
    const [rows] = await Database.getPool().execute<InvitationRow[]>(
      `SELECT ${INVITATION_COLUMNS} FROM project_invitations WHERE id = ? LIMIT 1`,
      [invitationId],
    );
    return rows[0] ? this.toRecord(rows[0]) : null;
  }

  public async findByInvitee(userId: number): Promise<InvitationRecord[]> {
    const [rows] = await Database.getPool().execute<InvitationRow[]>(
      `SELECT ${INVITATION_COLUMNS}
       FROM project_invitations
       WHERE invitee_id = ? AND status = 'INVITED' AND accepted_at IS NULL
       ORDER BY created_at DESC, id DESC`,
      [userId],
    );
    return rows.map((row) => this.toRecord(row));
  }

  public async hasPendingForInvitee(userId: number): Promise<boolean> {
    const [rows] = await Database.getPool().execute<(RowDataPacket & { found: number })[]>(
      "SELECT COUNT(*) AS found FROM project_invitations WHERE invitee_id = ? AND status = 'INVITED' AND accepted_at IS NULL", [userId],
    );
    return Number(rows[0]?.found ?? 0) > 0;
  }

  public async findInviteeIdByEmail(email: string): Promise<number | null> {
    const [rows] = await Database.getPool().execute<UserIdRow[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email.trim().toLowerCase()],
    );
    return rows[0]?.id ?? null;
  }

  public async updateStatus(invitationId: number, from: string, to: string): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "UPDATE project_invitations SET status = ? WHERE id = ? AND status = ? AND accepted_at IS NULL",
      [to, invitationId, from],
    );
    return result.affectedRows === 1;
  }

  public async acceptWithMember(
    invitationId: number,
    member: Omit<ProjectMemberRecord, "id" | "joinedAt" | "userName">,
  ): Promise<ProjectMemberRecord | null> {
    const connection = await Database.getPool().getConnection();
    try {
      await connection.beginTransaction();
      const [update] = await connection.execute<ResultSetHeader>(
        "UPDATE project_invitations SET accepted_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'INVITED' AND accepted_at IS NULL",
        [invitationId],
      );
      if (update.affectedRows !== 1) {
        await connection.rollback();
        return null;
      }

      const [insert] = await connection.execute<ResultSetHeader>(
        "INSERT INTO project_members (project_id, user_id, role, status, company_member_id) VALUES (?, ?, ?, ?, ?)",
        [member.projectId, member.userId, member.role, member.status, member.companyMemberId],
      );
      // The user is now a member, so their other pending invitations to this project can no longer be accepted.
      await connection.execute(
        "UPDATE project_invitations SET status = 'REVOKED' WHERE project_id = ? AND invitee_id = ? AND status = 'INVITED' AND accepted_at IS NULL AND id <> ?",
        [member.projectId, member.userId, invitationId],
      );
      const [rows] = await connection.execute<ProjectMemberRow[]>(
        `SELECT pm.id, pm.project_id, pm.user_id, u.name AS user_name, pm.role, pm.status, pm.company_member_id,
                DATE_FORMAT(CONVERT_TZ(pm.joined_at, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%sZ') AS joined_at
         FROM project_members pm INNER JOIN users u ON u.id = pm.user_id
         WHERE pm.id = ? LIMIT 1`,
        [insert.insertId],
      );
      await connection.commit();
      return this.toMemberRecord(rows[0]);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  private toRecord(row: InvitationRow): InvitationRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      inviteeId: row.invitee_id,
      role: row.role,
      companyMemberId: row.company_member_id,
      status: row.status,
      createdAt: row.created_at,
      acceptedAt: row.accepted_at,
    };
  }

  private toMemberRecord(row: ProjectMemberRow): ProjectMemberRecord {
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
