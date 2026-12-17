export type DocumentCategory = "INVOICE" | "PHOTO" | "CONTRACT" | "PLAN";

export interface StoredDocument {
  id: number;
  projectId: number;
  uploadedBy: number;
  originalName: string;
  storedName: string;
  mimeType: string;
  category: DocumentCategory;
  sizeBytes: number;
}

/** Shared document storage contract. Files are addressed by generated ids, never user paths. */
export interface FileStorage {
  store(projectId: number, uploadedBy: number, category: DocumentCategory, file: Express.Multer.File): Promise<StoredDocument>;
  findById(documentId: number): Promise<StoredDocument | null>;
  assertBelongsToProject(documentId: number, projectId: number, category?: DocumentCategory): Promise<void>;
  getAbsolutePath(document: StoredDocument): string;
}
