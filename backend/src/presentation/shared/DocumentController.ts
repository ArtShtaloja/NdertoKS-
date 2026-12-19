import { constants } from "node:fs";
import { access } from "node:fs/promises";
import type { Request, Response } from "express";
import type { IProjectsFacade } from "../../business/projects/IProjectsFacade.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import type { DocumentCategory, FileStorage } from "../../business/shared/FileStorage.js";
import { NotFoundError } from "../../business/shared/NotFoundError.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const projectIdSchema = /^\d+$/;
const roles = ["OWNER", "COMPANY", "ARCHITECT", "WORKER"] as const;

export class DocumentController {
  public constructor(private readonly storage: FileStorage, private readonly projects: IProjectsFacade, private readonly auth: AuthService) {}

  public upload = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = Number(request.body.projectId);
    if (!projectIdSchema.test(String(request.body.projectId)) || !Number.isSafeInteger(projectId) || projectId < 1) throw new ValidationError("A valid projectId is required.");
    const category = request.body.category;
    if (category !== "INVOICE" && category !== "PHOTO" && category !== "CONTRACT" && category !== "PLAN") throw new ValidationError("A valid document category is required.");
    await this.projects.assertProjectRole(projectId, actorId, roles);
    if (!request.file) throw new ValidationError("Choose a file to upload.");
    response.status(201).json(await this.storage.store(projectId, actorId, category as DocumentCategory, request.file));
  };

  public download = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const documentId = Number(request.params.documentId);
    if (!Number.isSafeInteger(documentId) || documentId < 1) throw new ValidationError("A valid document id is required.");
    const document = await this.storage.findById(documentId);
    if (!document) throw new NotFoundError("The document does not exist.");
    // Invoices show costs, and costs are only for the owner and the company (DDD), so other roles get 403.
    await this.projects.assertProjectRole(document.projectId, actorId, document.category === "INVOICE" ? ["OWNER", "COMPANY"] : roles);
    const file = this.storage.getAbsolutePath(document);
    await access(file, constants.R_OK).catch(() => { throw new NotFoundError("The document file is missing."); });
    response.type(document.mimeType).download(file, document.originalName);
  };

  private actorId(request: Request, response: Response): number | null {
    const header = request.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try { return this.auth.getCurrentUserId(header.slice("Bearer ".length)); } catch { /* invalid token */ }
    }
    response.status(401).json({ message: "Please log in again." });
    return null;
  }
}
