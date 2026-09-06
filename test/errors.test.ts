import { describe, it, expect } from "vitest";
import {
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "../src/errors";

describe("AppError", () => {
  it("sets message, statusCode, errorCode", () => {
    const err = new AppError("custom failure", 418, "TEAPOT");
    expect(err.message).toBe("custom failure");
    expect(err.statusCode).toBe(418);
    expect(err.errorCode).toBe("TEAPOT");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
    expect(err.name).toBe("AppError");
    expect(err.stack).toContain("custom failure");
  });

  it("defaults to 500 / INTERNAL_ERROR", () => {
    const err = new AppError("oops");
    expect(err.statusCode).toBe(500);
    expect(err.errorCode).toBe("INTERNAL_ERROR");
  });
});

describe("built-in error subclasses", () => {
  it("NotFoundError -> 404", () => {
    const err = new NotFoundError("User not found");
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(404);
    expect(err.errorCode).toBe("NOT_FOUND");
  });

  it("ValidationError -> 400", () => {
    const err = new ValidationError("Bad payload", { field: "email" });
    expect(err.statusCode).toBe(400);
    expect(err.errorCode).toBe("VALIDATION_ERROR");
    expect(err.details).toEqual({ field: "email" });
  });

  it("UnauthorizedError -> 401", () => {
    expect(new UnauthorizedError().statusCode).toBe(401);
  });

  it("ForbiddenError -> 403", () => {
    expect(new ForbiddenError().statusCode).toBe(403);
  });

  it("ConflictError -> 409", () => {
    expect(new ConflictError().statusCode).toBe(409);
  });

  it("instanceof chain works for catch blocks", () => {
    const err: unknown = new NotFoundError();
    expect(err instanceof AppError).toBe(true);
    expect(err instanceof Error).toBe(true);
  });
});
