// Throw from services/middleware: throw new AppError(400, "Email already exists", "email"). error.plugin builds the response.
export class AppError extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly field?: string
  ) {
    super(message);
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
}
