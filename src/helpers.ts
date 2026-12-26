import { assertErrorStatus } from "./status";

export interface SuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta: Record<string, unknown> | null;
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  message: string;
  errorCode: string;
  details: unknown;
  timestamp: string;
}

export interface PaginationInput {
  page: number;
  limit: number;
  total: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T = unknown> {
  success: true;
  data: T;
  pagination: PaginationMeta;
}

/** Build a standardized success response object. */
export function success<T = null>(
  data: T = null as T,
  message = "Success",
  meta?: Record<string, unknown>
): SuccessResponse<T> {
  return {
    success: true,
    message,
    data,
    meta: meta ?? null,
    timestamp: new Date().toISOString(),
  };
}

/** Build a standardized error response object. */
export function error(
  message = "Something went wrong",
  statusCode = 500,
  errorCode = "INTERNAL_ERROR",
  details?: unknown
): ErrorResponse {
  assertErrorStatus(statusCode);
  return {
    success: false,
    message,
    errorCode,
    details: details === undefined ? null : details,
    timestamp: new Date().toISOString(),
  };
}

export interface PaginationQueryOptions {
  /** Used when the query has no usable limit. Default 20. */
  defaultLimit?: number;
  /** Larger limits are lowered to this. Default 100. */
  maxLimit?: number;
}

export interface PaginationQuery {
  page: number;
  limit: number;
  /** Rows to skip in the database query: (page - 1) * limit. */
  offset: number;
}

const positiveInteger = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : typeof value === "string" && /^\s*\+?\d+\s*$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};

/**
 * Read `page` and `limit` from a query string object, for example `req.query`. It never throws:
 * a missing or invalid page becomes 1, a missing or invalid limit becomes `defaultLimit`, and a limit above `maxLimit` is lowered to it.
 */
export function parsePagination(query: unknown, options: PaginationQueryOptions = {}): PaginationQuery {
  const { maxLimit = 100 } = options;
  const defaultLimit = options.defaultLimit ?? Math.min(20, maxLimit);
  if (positiveInteger(maxLimit) === null) throw new RangeError("maxLimit must be a positive safe integer");
  if (positiveInteger(defaultLimit) === null || defaultLimit > maxLimit) {
    throw new RangeError("defaultLimit must be a positive safe integer that is not above maxLimit");
  }
  const input = (typeof query === "object" && query !== null ? query : {}) as Record<string, unknown>;
  const limit = Math.min(positiveInteger(input.limit) ?? defaultLimit, maxLimit);
  const page = positiveInteger(input.page) ?? 1;
  const offset = (page - 1) * limit;
  // a page this large cannot exist, and its offset could not be used in a query
  return Number.isSafeInteger(offset) ? { page, limit, offset } : { page: 1, limit, offset: 0 };
}

/** Build a standardized paginated response object. */
export function paginate<T = unknown>(
  data: T,
  { page, limit, total }: PaginationInput
): PaginatedResponse<T> {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError("page must be a positive safe integer");
  }
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive safe integer");
  }
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError("total must be a non-negative safe integer");
  }
  const totalPages = Math.ceil(total / limit);
  return {
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}