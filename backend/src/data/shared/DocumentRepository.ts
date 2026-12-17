import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { DocumentCategory, StoredDocument } from "../../business/shared/FileStorage.js";
import { Database } from "./Database.js";

interface DocumentRow extends RowDataPacket {
  id: number; project_id: number; uploaded_by: number; original_name: string; stored_name: string;
  mime_type: string; category: DocumentCategory; size_bytes: number;
}

export class DocumentRepository {
  public async insert(document: Omit<StoredDocument, "id">): Promise<StoredDocument> {
    const [result] = await Database.getPool().execute<ResultSetHeader>(
      `INSERT INTO documents (project_id, uploaded_by, original_name, stored_name, mime_type, category, size_bytes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [document.projectId, document.uploadedBy, document.originalName, document.storedName,
        document.mimeType, document.category, document.sizeBytes],
    );
    return { ...document, id: result.insertId };
  }

  public async findById(id: number): Promise<StoredDocument | null> {
    const [rows] = await Database.getPool().execute<DocumentRow[]>(
      `SELECT id, project_id, uploaded_by, original_name, stored_name, mime_type, category, size_bytes
       FROM documents WHERE id = ? LIMIT 1`, [id],
    );
    const row = rows[0];
    return row ? { id: row.id, projectId: row.project_id, uploadedBy: row.uploaded_by,
      originalName: row.original_name, storedName: row.stored_name, mimeType: row.mime_type,
      category: row.category, sizeBytes: row.size_bytes } : null;
  }

  public async belongsToProject(id: number, projectId: number, category?: DocumentCategory): Promise<boolean> {
    const [rows] = await Database.getPool().execute<(RowDataPacket & { found: number })[]>(
      `SELECT COUNT(*) AS found FROM documents WHERE id = ? AND project_id = ?${category ? " AND category = ?" : ""}`,
      category ? [id, projectId, category] : [id, projectId],
    );
    return Number(rows[0]?.found ?? 0) > 0;
  }
}
