import type { Request, Response } from "express";
import { z } from "zod";
import type { AuthService } from "../../business/shared/AuthService.js";
import type { DashboardService } from "../../business/dashboard/DashboardService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const projectIdSchema = z.coerce.number().int().positive().max(2147483647);

export class DashboardController {
  public constructor(private readonly dashboard: DashboardService, private readonly auth: AuthService) {}

  public listProjects = async (request: Request, response: Response): Promise<void> => {
    const userId = this.actorId(request, response);
    if (userId === null) return;
    response.json(await this.dashboard.listProjects(userId));
  };

  public getProject = async (request: Request, response: Response): Promise<void> => {
    const userId = this.actorId(request, response);
    if (userId === null) return;
    const parsed = projectIdSchema.safeParse(request.query.projectId);
    if (!parsed.success) throw new ValidationError("projectId must be a positive integer.");
    response.json(await this.dashboard.openProject(userId, parsed.data));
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
