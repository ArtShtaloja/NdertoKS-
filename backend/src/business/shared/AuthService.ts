import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserRepository, type UserRecord } from "../../data/shared/UserRepository.js";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthError extends Error {
  public constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export class AuthService {
  public constructor(private readonly users: UserRepository = new UserRepository()) {}

  public async register(name: string, email: string, phone: string | null, password: string): Promise<AuthResult> {
    this.getJwtSecret();
    const normalizedEmail = email.trim().toLowerCase();
    if (await this.users.findByEmail(normalizedEmail)) {
      throw new AuthError(409, "An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await this.users.create(name.trim(), normalizedEmail, phone?.trim() || null, passwordHash);
      return this.createAuthResult(user);
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new AuthError(409, "An account with this email already exists.");
      throw error;
    }
  }

  public async login(email: string, password: string): Promise<AuthResult> {
    this.getJwtSecret();
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AuthError(401, "Email or password is incorrect.");
    }
    return this.createAuthResult(user);
  }

  public async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) throw new AuthError(401, "The account could not be verified.");
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AuthError(400, "The current password is incorrect.");
    }
    if (currentPassword === newPassword) {
      throw new AuthError(400, "Choose a password different from the current one.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    if (!(await this.users.updatePasswordHash(userId, passwordHash))) {
      throw new AuthError(401, "The account could not be verified.");
    }
  }

  public getCurrentUserId(token: string): number {
    const payload = jwt.verify(token, this.getJwtSecret());
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      throw new AuthError(401, "Invalid authentication token.");
    }
    const userId = Number(payload.sub);
    if (!Number.isSafeInteger(userId) || userId < 1) throw new AuthError(401, "Invalid authentication token.");
    return userId;
  }

  private createAuthResult(user: UserRecord): AuthResult {
    const token = jwt.sign({}, this.getJwtSecret(), {
      subject: String(user.id),
      expiresIn: 86400,
    });
    return { token, user: { id: user.id, name: user.name, email: user.email } };
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET must be configured.");
    return secret;
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY";
}
