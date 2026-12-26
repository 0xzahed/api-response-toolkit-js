import express from "express";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { paginate, parsePagination, success } from "../src/index";
import { asyncHandler, errorHandler, responseToolkit } from "../src/express-entry";
import { responseToolkit as fastifyToolkit } from "../src/fastify-entry";

describe("parsePagination()", () => {
  it.each([
    [{}, { page: 1, limit: 20, offset: 0 }],
    [{ page: "3", limit: "10" }, { page: 3, limit: 10, offset: 20 }],
    [{ page: 2, limit: 5 }, { page: 2, limit: 5, offset: 5 }],
    [{ page: "0", limit: "0" }, { page: 1, limit: 20, offset: 0 }],
    [{ page: "-1", limit: "-5" }, { page: 1, limit: 20, offset: 0 }],
    [{ page: "1.5", limit: "abc" }, { page: 1, limit: 20, offset: 0 }],
    [{ page: "", limit: "1e3" }, { page: 1, limit: 20, offset: 0 }],
    [{ page: ["2", "3"], limit: { a: 1 } }, { page: 1, limit: 20, offset: 0 }],
    [{ limit: "5000" }, { page: 1, limit: 100, offset: 0 }],
    [{ page: "9007199254740991", limit: "100" }, { page: 1, limit: 100, offset: 0 }],
    [{ page: "99999999999999999999" }, { page: 1, limit: 20, offset: 0 }],
    [undefined, { page: 1, limit: 20, offset: 0 }],
    [null, { page: 1, limit: 20, offset: 0 }],
  ])("%j", (query, expected) => {
    expect(parsePagination(query)).toEqual(expected);
  });
  it("uses the options", () => {
    expect(parsePagination({}, { defaultLimit: 50 }).limit).toBe(50);
    expect(parsePagination({ limit: "80" }, { maxLimit: 50 }).limit).toBe(50);
    expect(parsePagination({}, { maxLimit: 10 }).limit).toBe(10);
  });
  it.each([{ maxLimit: 0 }, { defaultLimit: 0 }, { defaultLimit: 200 }, { maxLimit: 1.5 }])("rejects the options %j", (options) => {
    expect(() => parsePagination({}, options)).toThrow(RangeError);
  });
  it("always gives values that paginate() accepts", () => {
    for (const limit of ["0", "-1", "x", "", "100000"]) {
      const { page, limit: size } = parsePagination({ page: limit, limit });
      expect(() => paginate([], { page, limit: size, total: 0 })).not.toThrow();
    }
  });
});

describe("success() without data", () => {
  it("keeps the data field as null", () => {
    expect(success().data).toBeNull();
    expect(success(undefined, "Deleted")).toMatchObject({ data: null, message: "Deleted" });
    expect(success(0).data).toBe(0);
    expect(success("").data).toBe("");
    expect(success(false).data).toBe(false);
  });
  it("works in Express, and ?limit=0 is not a server error", async () => {
    const app = express();
    app.use(responseToolkit());
    app.get("/done", (_req, res) => { res.success(); });
    app.get("/list", asyncHandler((req, res) => {
      const { page, limit } = parsePagination(req.query);
      res.paginate([], { page, limit, total: 0 });
    }));
    app.use(errorHandler());
    const server = app.listen(0);
    try {
      const { port } = server.address() as { port: number };
      expect(await (await fetch(`http://127.0.0.1:${port}/done`)).json()).toMatchObject({ success: true, data: null });
      const list = await fetch(`http://127.0.0.1:${port}/list?limit=0&page=abc`);
      expect(list.status).toBe(200);
      expect(await list.json()).toMatchObject({ pagination: { page: 1, limit: 20 } });
    } finally {
      server.close();
    }
  });
  it("works in Fastify", async () => {
    const app = Fastify();
    await app.register(fastifyToolkit);
    app.get("/done", (_req, reply) => { reply.success(); });
    expect((await app.inject("/done")).json()).toMatchObject({ success: true, data: null });
    await app.close();
  });
});
