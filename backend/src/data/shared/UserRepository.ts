import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { Database } from "./Database.js";

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string;
}

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  password_hash: string;
}

export class UserRepository {
  public async findById(id: number): Promise<UserRecord | null> {
    const [rows] = await Database.getPool().execute<UserRow[]>(
      "SELECT id, name, email, phone, password_hash FROM users WHERE id = ? LIMIT 1",
      [id],
    );
    const row = rows[0];
    return row ? this.toRecord(row) : null;
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    const [rows] = await Database.getPool().execute<UserRow[]>(
      "SELECT id, name, email, phone, password_hash FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    const row = rows[0];
    return row ? this.toRecord(row) : null;
  }

  public async create(name: string, email: string, phone: string | null, passwordHash: string): Promise<UserRecord> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)",
      [name, email, phone, passwordHash],
    );
    return { id: result.insertId, name, email, phone, passwordHash };
  }

  public async updatePasswordHash(id: number, passwordHash: string): Promise<boolean> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      "UPDATE users SET password_hash = ? WHERE id = ?",
      [passwordHash, id],
    );
    return result.affectedRows === 1;
  }

  private toRecord(row: UserRow): UserRecord {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      passwordHash: row.password_hash,
    };
  }
}
