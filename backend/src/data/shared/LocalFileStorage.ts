import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { DocumentCategory, FileStorage, StoredDocument } from "../../business/shared/FileStorage.js";
import { NotFoundError } from "../../business/shared/NotFoundError.js";
import { ValidationError } from "../../business/shared/ValidationError.js";
import { DocumentRepository } from "./DocumentRepository.js";

const MAX_SIZE = 10 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

/** Writes approved files under backend/uploads and persists only generated filenames. */
export class LocalFileStorage implements FileStorage {
  private readonly directory = path.resolve(process.cwd(), "uploads");

  public constructor(private readonly documents = new DocumentRepository()) {}

  public async store(projectId: number, uploadedBy: number, category: DocumentCategory, file: Express.Multer.File): Promise<StoredDocument> {
    if (!file || file.size < 1 || file.size > MAX_SIZE) throw new ValidationError("Upload a file smaller than 10 MB.");
    const extension = MIME_EXTENSIONS[file.mimetype];
    if (!extension || (category === "PHOTO" && !file.mimetype.startsWith("image/")) ||
        (category === "INVOICE" && !["application/pdf", "image/jpeg", "image/png"].includes(file.mimetype))) {
      throw new ValidationError("This file type is not supported.");
    }
    if (!hasValidSignature(file.buffer, file.mimetype)) throw new ValidationError("The file contents do not match its file type.");
    const storedName = `${randomUUID()}${extension}`;
    await mkdir(this.directory, { recursive: true });
    const absolutePath = path.join(this.directory, storedName);
    await writeFile(absolutePath, file.buffer, { flag: "wx" });
    try {
      return await this.documents.insert({ projectId, uploadedBy, originalName: path.basename(file.originalname).slice(0, 255),
        storedName, mimeType: file.mimetype, category, sizeBytes: file.size });
    } catch (error) {
      await unlink(absolutePath).catch(() => undefined);
      throw error;
    }
  }

  public findById(documentId: number): Promise<StoredDocument | null> { return this.documents.findById(documentId); }

  public async assertBelongsToProject(documentId: number, projectId: number, category?: DocumentCategory): Promise<void> {
    if (!(await this.documents.belongsToProject(documentId, projectId, category))) {
      throw new NotFoundError("The uploaded document does not belong to this project.");
    }
  }

  public getAbsolutePath(document: StoredDocument): string { return path.join(this.directory, document.storedName); }
}

function hasValidSignature(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "application/pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mimeType === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}
