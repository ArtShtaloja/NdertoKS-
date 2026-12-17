import type { Request, Response } from "express";
import { z } from "zod";
import { AuthError, AuthService } from "../../business/shared/AuthService.js";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(40).optional().nullable(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

export class AuthController {
  public constructor(private readonly auth: AuthService = new AuthService()) {}

  public register = async (request: Request, response: Response): Promise<void> => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ message: "Please provide a valid name, email, and password of at least 8 characters." });
      return;
    }

    try {
      const result = await this.auth.register(
        parsed.data.name,
        parsed.data.email,
        parsed.data.phone ?? null,
        parsed.data.password,
      );
      response.status(201).json(result);
    } catch (error) {
      this.sendError(response, error);
    }
  };

  public login = async (request: Request, response: Response): Promise<void> => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ message: "Please provide a valid email and password." });
      return;
    }

    try {
      response.status(200).json(await this.auth.login(parsed.data.email, parsed.data.password));
    } catch (error) {
      this.sendError(response, error);
    }
  };

  public changePassword = async (request: Request, response: Response): Promise<void> => {
    const parsed = changePasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ message: "The new password must contain at least 8 characters." });
      return;
    }

    try {
      const authorization = request.headers.authorization;
      if (!authorization?.startsWith("Bearer ")) throw new AuthError(401, "Authentication is required.");
      const userId = this.auth.getCurrentUserId(authorization.slice("Bearer ".length));
      await this.auth.changePassword(userId, parsed.data.currentPassword, parsed.data.newPassword);
      response.status(204).send();
    } catch (error) {
      this.sendError(response, error);
    }
  };

  private sendError(response: Response, error: unknown): void {
    if (error instanceof AuthError) {
      response.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("Authentication request failed:", error);
    const message = process.env.NODE_ENV !== "production" && error instanceof Error
      ? error.message
      : "Unable to complete the authentication request.";
    response.status(500).json({ message });
  }
}
