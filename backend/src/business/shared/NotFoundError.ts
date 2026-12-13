import { AppError } from "./AppError.js";

/** HTTP 404. */
export class NotFoundError extends AppError {
  public constructor(message = "The requested item was not found.") {
    super(404, message);
  }
}
