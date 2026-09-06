import { describe, it, expect } from "vitest";
import { success, error, paginate } from "../src/helpers";

describe("success()", () => {
  it("returns a standardized success shape", () => {
    const res = success({ id: 1 }, "Fetched user");
    expect(res.success).toBe(true);
    expect(res.message).toBe("Fetched user");
    expect(res.data).toEqual({ id: 1 });
    expect(typeof res.timestamp).toBe("string");
  });

  it("defaults message to 'Success'", () => {
    const res = success({ ok: true });
    expect(res.message).toBe("Success");
  });

  it("defaults meta to null when not provided", () => {
    const withMeta = success([1, 2], "ok", { count: 2 });
    expect(withMeta.meta).toEqual({ count: 2 });

    const withoutMeta = success([1, 2]);
    expect(withoutMeta.meta).toBeNull();
  });
});

describe("error()", () => {
  it("returns a standardized error shape", () => {
    const res = error("Not found", 404, "NOT_FOUND");
    expect(res.success).toBe(false);
    expect(res.message).toBe("Not found");
    expect(res.errorCode).toBe("NOT_FOUND");
  });

  it("defaults message and errorCode", () => {
    const res = error();
    expect(res.message).toBe("Something went wrong");
    expect(res.errorCode).toBe("INTERNAL_ERROR");
  });

  it("includes details only when provided", () => {
    const withDetails = error("Bad input", 400, "VALIDATION_ERROR", { field: "email" });
    expect(withDetails.details).toEqual({ field: "email" });

    const withoutDetails = error("Bad input");
    expect(withoutDetails.details).toBeNull();
  });
});

describe("paginate()", () => {
  it("computes totalPages, hasNext, hasPrev correctly", () => {
    const res = paginate([1, 2, 3], { page: 2, limit: 10, total: 25 });
    expect(res.pagination.totalPages).toBe(3);
    expect(res.pagination.hasNext).toBe(true);
    expect(res.pagination.hasPrev).toBe(true);
  });

  it("hasPrev is false on page 1", () => {
    const res = paginate([], { page: 1, limit: 10, total: 25 });
    expect(res.pagination.hasPrev).toBe(false);
  });

  it("hasNext is false on the last page", () => {
    const res = paginate([], { page: 3, limit: 10, total: 25 });
    expect(res.pagination.hasNext).toBe(false);
  });

  it("handles zero total gracefully", () => {
    const res = paginate([], { page: 1, limit: 10, total: 0 });
    expect(res.pagination.totalPages).toBe(0);
    expect(res.pagination.hasNext).toBe(false);
    expect(res.pagination.hasPrev).toBe(false);
  });
});
