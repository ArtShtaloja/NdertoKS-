import { AppError } from "./AppError.js";

/** HTTP 403. */
export class ForbiddenError extends AppError {
  public constructor(message = "You are not allowed to do this.") {
    super(403, message);
  }
}
