import { AppError } from "./AppError.js";

/** HTTP 400. */
export class ValidationError extends AppError {
  public constructor(message = "The request data is not valid.") {
    super(400, message);
  }
}
