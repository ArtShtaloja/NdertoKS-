/** Base class for every error that should reach the client with its own HTTP status code. */
export class AppError extends Error {
  public constructor(public readonly statusCode: number, message: string) {
    super(message);
    this.name = new.target.name;
  }
}
