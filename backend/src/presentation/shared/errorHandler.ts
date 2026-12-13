import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../business/shared/AppError.js";

/** Answers 404 in JSON for an /api path that no module handles. */
export function notFoundHandler(_request: Request, response: Response): void {
  response.status(404).json({ message: "This API route does not exist." });
}

/**
 * The last middleware in app.ts. An AppError gets its own status code, a broken JSON body gets 400,
 * and anything else gets 500 (the details go to the server log only).
 */
export function errorHandler(error: unknown, _request: Request, response: Response, _next: NextFunction): void {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ message: error.message });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({ message: "The request body is not valid JSON." });
    return;
  }
  console.error("Unhandled error:", error);
  response.status(500).json({ message: "Something went wrong on the server." });
}
