import { AppError } from "./AppError.js";

/** HTTP 409. */
export class ConflictError extends AppError {
  public constructor(message = "The request conflicts with the current state.") {
    super(409, message);
  }
}
