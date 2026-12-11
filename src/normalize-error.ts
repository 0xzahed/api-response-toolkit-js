import { AppError } from "./errors";
import { error, type ErrorResponse } from "./helpers";
import { isErrorStatus } from "./status";

export function normalizeError(err: unknown): { statusCode: number; body: ErrorResponse } {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      body: error(err.message, err.statusCode, err.errorCode, err.details),
    };
  }

  const candidate = err && typeof err === "object" ? err as Record<string, unknown> : {};
  const statusCode = isErrorStatus(candidate.statusCode) ? candidate.statusCode
    : isErrorStatus(candidate.status) ? candidate.status : 500;
  const isClientError = statusCode < 500;
  const message = isClientError && typeof candidate.message === "string"
    ? candidate.message : isClientError ? "Request failed" : "Internal server error";
  const errorCode = isClientError
    ? Array.isArray(candidate.validation) ? "VALIDATION_ERROR"
      : typeof candidate.code === "string" ? candidate.code : "REQUEST_ERROR"
    : "INTERNAL_ERROR";

  return { statusCode, body: error(message, statusCode, errorCode) };
}

/** True for errors the app threw on purpose with a 4xx status (validation, not found, ...). Those are not worth a stack trace in the default log. */
export function isExpectedClientError(err: unknown): boolean {
  const e = err as { isOperational?: unknown; statusCode?: unknown } | null;
  return !!e && e.isOperational === true && typeof e.statusCode === "number" && e.statusCode >= 400 && e.statusCode < 500;
}
