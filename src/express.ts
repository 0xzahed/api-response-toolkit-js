import type { Request, Response, NextFunction, RequestHandler, ErrorRequestHandler } from "express";
import type { ParamsDictionary, Query } from "express-serve-static-core";
import { NotFoundError } from "./errors";
import { success, error, paginate, type PaginationInput } from "./helpers";
import { isExpectedClientError, normalizeError } from "./normalize-error";

declare module "express-serve-static-core" {
  interface Response {
    success: <T = unknown>(data: T, message?: string, meta?: Record<string, unknown>) => this;
    error: (message?: string, statusCode?: number, errorCode?: string, details?: unknown) => this;
    paginate: <T = unknown>(data: T, pagination: PaginationInput) => this;
  }
}

export interface ErrorHandlerOptions {
  logger?: (err: unknown) => void;
}

/**
 * Attaches res.success(), res.error(), and res.paginate() helpers
 * to every response. Register this before your routes.
 */
export function responseToolkit(): RequestHandler {
  return (_req, res, next) => {
    res.success = (data, message, meta) => res.json(success(data, message, meta));

    res.error = (message, statusCode = 500, errorCode = "INTERNAL_ERROR", details) => {
      const body = error(message, statusCode, errorCode, details);
      return res.status(statusCode).json(body);
    };

    res.paginate = (data, pagination) => res.json(paginate(data, pagination));

    next();
  };
}

/**
 * Answers every request that no route handled with the standard 404 error.
 * Register it after all routes and before errorHandler().
 */
export function notFoundHandler(): RequestHandler {
  return (req, _res, next) => next(new NotFoundError(`Route ${req.method} ${req.path} not found`));
}

/**
 * Global error-handling middleware. Register this LAST, after all routes.
 * Catches AppError instances (and generic errors) and formats them
 * using the standard error response shape.
 */
export function errorHandler(options: ErrorHandlerOptions = {}): ErrorRequestHandler {
  // Without a custom logger, expected 4xx errors (NotFoundError, ValidationError, ...) are not logged; unexpected errors and 5xx are.
  const log = options.logger ?? ((err: unknown) => { if (!isExpectedClientError(err)) console.error(err); });

  return (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    log(err);
    const { statusCode, body } = normalizeError(err);
    res.status(statusCode).json(body);
  };
}

/**
 * Wraps an async route handler so thrown/rejected errors are
 * forwarded to next() automatically (avoids try/catch boilerplate).
 */
export function asyncHandler<
  P = ParamsDictionary,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = Query,
  Locals extends Record<string, unknown> = Record<string, unknown>,
>(
  fn: (req: Request<P, ResBody, ReqBody, ReqQuery, Locals>, res: Response<ResBody, Locals>, next: NextFunction) => unknown
): RequestHandler<P, ResBody, ReqBody, ReqQuery, Locals> {
  return (req, res, next) => Promise.resolve().then(() => fn(req, res, next)).catch(next);
}
