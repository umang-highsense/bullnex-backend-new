import { AppError } from "./appError";
import { HttpStatus } from "../http/status";

export function mapDbError(err: unknown): AppError | null {
  if (!err || typeof err !== "object") return null;
  const e = err as any;
  const pg = e.parent ?? e.original;
  const code: unknown = pg?.code;
  // Only real Postgres SQLSTATE codes, so Fastify's own codes (FST_ERR_...) are not treated as DB errors.
  if (typeof code !== "string" || !/^[0-9A-Z]{5}$/.test(code)) return null;

  if (code === "23505") return new AppError(HttpStatus.CONFLICT, "Resource already exists");
  if (code === "23503") return new AppError(HttpStatus.BAD_REQUEST, "Invalid reference");
  if (code === "23502") return new AppError(HttpStatus.BAD_REQUEST, "Missing required field");
  return new AppError(HttpStatus.INTERNAL_SERVER_ERROR, "Database error");
}
