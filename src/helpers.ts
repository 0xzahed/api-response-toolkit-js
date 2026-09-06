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
export function success<T = unknown>(
  data: T,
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