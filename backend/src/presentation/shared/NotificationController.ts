import type { Request, Response } from "express";
import { z } from "zod";
import type { NotificationRepository } from "../../data/shared/NotificationRepository.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const id = z.coerce.number().int().positive().max(2147483647);

export class NotificationController {
  public constructor(private readonly notifications: NotificationRepository, private readonly auth: AuthService) {}

  public list = async (request: Request, response: Response): Promise<void> => {
    const userId = this.userId(request, response);
    if (userId === null) return;
    const [items, unreadCount] = await Promise.all([
      this.notifications.listForUser(userId), this.notifications.unreadCount(userId),
    ]);
    response.json({ items, unreadCount });
  };

  public markRead = async (request: Request, response: Response): Promise<void> => {
    const userId = this.userId(request, response);
    if (userId === null) return;
    const parsed = id.safeParse(request.params.notificationId);
    if (!parsed.success) throw new ValidationError("notificationId must be a positive integer.");
    await this.notifications.markRead(userId, parsed.data);
    response.status(204).end();
  };

  private userId(request: Request, response: Response): number | null {
    const header = request.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try { return this.auth.getCurrentUserId(header.slice("Bearer ".length)); } catch { /* invalid token */ }
    }
    response.status(401).json({ message: "Please log in again." });
    return null;
  }
}
