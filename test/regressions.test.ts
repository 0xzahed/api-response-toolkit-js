import { describe, expect, it, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import Fastify from "fastify";
import * as core from "../src/index";
import { asyncHandler, errorHandler } from "../src/express";
import { responseToolkit } from "../src/fastify";

describe("response contracts", () => {
  it("keeps the core entry framework agnostic", () => {
    expect(Object.keys(core).sort()).toEqual([
      "AppError", "BadRequestError", "ConflictError", "ForbiddenError", "NotFoundError",
      "TooManyRequestsError", "UnauthorizedError", "UnprocessableEntityError", "ValidationError",
      "error", "paginate", "parsePagination", "success", "validate",
    ].sort());
  });

  it("keeps optional fields present in JSON", () => {
    expect(JSON.parse(JSON.stringify(core.success(null)))).toEqual({
      success: true, message: "Success", data: null, meta: null, timestamp: expect.any(String),
    });
    expect(JSON.parse(JSON.stringify(core.error()))).toEqual({
      success: false, message: "Something went wrong", errorCode: "INTERNAL_ERROR",
      details: null, timestamp: expect.any(String),
    });
  });

  it("uses the requested pagination shape without a timestamp", () => {
    expect(core.paginate([], { page: 1, limit: 10, total: 0 })).toEqual({
      success: true, data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });
  });

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid page/limit %s", value => {
    expect(() => core.paginate([], { page: value, limit: 10, total: 0 })).toThrow(RangeError);
    expect(() => core.paginate([], { page: 1, limit: value, total: 0 })).toThrow(RangeError);
  });

  it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid total %s", total => {
    expect(() => core.paginate([], { page: 1, limit: 10, total })).toThrow(RangeError);
  });
});

describe("Express error boundaries", () => {
  it("forwards errors after headers have already been sent", () => {
    const err = new Error("failure");
    const next = vi.fn();
    const res = { headersSent: true, status: vi.fn() };
    errorHandler({ logger: vi.fn() })(err, {} as Request, res as unknown as Response, next);
    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("forwards synchronous throws from an async wrapper", async () => {
    const err = new Error("failure");
    const next = vi.fn();
    const handler = asyncHandler(() => { throw err; });
    await handler({} as Request, {} as Response, next as NextFunction);
    expect(next).toHaveBeenCalledWith(err);
  });

  it("does not disclose unexpected error messages", () => {
    const json = vi.fn();
    const res = { status: vi.fn().mockReturnValue({ json }) };
    errorHandler({ logger: vi.fn() })(new Error("private internal context"), {} as Request, res as unknown as Response, vi.fn());
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: "Internal server error" }));
  });
});

describe("Fastify error boundary", () => {
  it("hides unexpected messages and formats schema validation failures", async () => {
    const app = Fastify();
    try {
      await app.register(responseToolkit, { logger: vi.fn() });
      app.get("/unexpected", () => { throw new Error("private internal context"); });
      app.post("/validation", { schema: { body: { type: "object", required: ["email"], properties: { email: { type: "string" } } } } }, async (_req, reply) => reply.success(null));
      const unexpected = await app.inject("/unexpected");
      expect(unexpected.statusCode).toBe(500);
      expect(unexpected.json().message).toBe("Internal server error");
      const validation = await app.inject({ method: "POST", url: "/validation", payload: {} });
      expect(validation.statusCode).toBe(400);
      expect(validation.json().errorCode).toBe("VALIDATION_ERROR");
    } finally {
      await app.close();
    }
  });
});

describe("default error logging", () => {
  const mkRes = () => ({ headersSent: false, status: vi.fn().mockReturnValue({ json: vi.fn() }) });
  it("does not log expected 4xx errors but logs unexpected ones", async () => {
    const { NotFoundError } = await import("../src/errors");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    errorHandler()(new NotFoundError("nope"), {} as Request, mkRes() as unknown as Response, vi.fn());
    expect(spy).not.toHaveBeenCalled();
    errorHandler()(new Error("boom"), {} as Request, mkRes() as unknown as Response, vi.fn());
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
  it("still calls a custom logger for every error", async () => {
    const { NotFoundError } = await import("../src/errors");
    const logger = vi.fn();
    errorHandler({ logger })(new NotFoundError("nope"), {} as Request, mkRes() as unknown as Response, vi.fn());
    expect(logger).toHaveBeenCalledTimes(1);
  });
});
