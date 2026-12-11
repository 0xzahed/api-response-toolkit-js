import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import Fastify from "fastify";

const require = createRequire(import.meta.url);
const formats = {
  esm: {
    core: await import("@0xzahed/api-response-toolkit-js"),
    express: await import("@0xzahed/api-response-toolkit-js/express"),
    fastify: await import("@0xzahed/api-response-toolkit-js/fastify"),
  },
  cjs: {
    core: require("@0xzahed/api-response-toolkit-js"),
    express: require("@0xzahed/api-response-toolkit-js/express"),
    fastify: require("@0xzahed/api-response-toolkit-js/fastify"),
  },
};

function withoutTimestamp(body) {
  const { timestamp, ...rest } = body;
  assert.equal(new Date(timestamp).toISOString(), timestamp);
  return rest;
}

function assertError(body, message, errorCode, details = null) {
  assert.deepEqual(withoutTimestamp(body), { success: false, message, errorCode, details });
}

for (const [format, toolkit] of Object.entries(formats)) {
  test(`${format}: built entry points share core error classes`, () => {
    assert.equal(toolkit.core.AppError, toolkit.express.AppError);
    assert.equal(toolkit.core.AppError, toolkit.fastify.AppError);
    assert(new toolkit.core.NotFoundError() instanceof toolkit.express.AppError);
  });

  test(`${format}: real Express HTTP endpoints using dist exports`, async () => {
    const { responseToolkit, asyncHandler, errorHandler } = toolkit.express;
    const { NotFoundError, ValidationError } = toolkit.core;
    const logged = [];
    const app = express();
    app.use(responseToolkit());
    app.use(express.json());
    app.get("/success", (_req, res) => res.success({ id: 1 }, "Fetched", { source: "test" }));
    app.get("/created", (_req, res) => res.status(201).success({ id: 2 }));
    app.get("/missing", () => { throw new NotFoundError("User not found"); });
    app.get("/pagination", (_req, res) => res.paginate([11, 12], { page: 2, limit: 10, total: 12 }));
    app.get("/async", asyncHandler(async () => {
      await Promise.resolve();
      throw new ValidationError("Invalid email", { field: "email" });
    }));
    app.get("/manual", (_req, res) => res.error("Conflict", 409, "CONFLICT", { id: 1 }));
    app.get("/unexpected", asyncHandler(async () => { throw new Error("private internal context"); }));
    app.post("/body", (req, res) => res.success(req.body));
    app.use((_req, _res, next) => next(new NotFoundError()));
    app.use(errorHandler({ logger: err => logged.push(err) }));
    const server = app.listen(0, "127.0.0.1");
    try {
      await once(server, "listening");
      const base = `http://127.0.0.1:${server.address().port}`;
      async function request(path, status, options) {
        const response = await fetch(`${base}${path}`, options);
        assert.equal(response.status, status, path);
        assert.match(response.headers.get("content-type"), /application\/json/);
        return response.json();
      }
      assert.deepEqual(withoutTimestamp(await request("/success", 200)), {
        success: true, message: "Fetched", data: { id: 1 }, meta: { source: "test" },
      });
      assert.deepEqual(withoutTimestamp(await request("/created", 201)), {
        success: true, message: "Success", data: { id: 2 }, meta: null,
      });
      assertError(await request("/missing", 404), "User not found", "NOT_FOUND");
      assert.deepEqual(await request("/pagination", 200), {
        success: true, data: [11, 12],
        pagination: { page: 2, limit: 10, total: 12, totalPages: 2, hasNext: false, hasPrev: true },
      });
      assertError(await request("/async", 400), "Invalid email", "VALIDATION_ERROR", { field: "email" });
      assertError(await request("/manual", 409), "Conflict", "CONFLICT", { id: 1 });
      assertError(await request("/unexpected", 500), "Internal server error", "INTERNAL_ERROR");
      assertError(await request("/unknown", 404), "Resource not found", "NOT_FOUND");
      const malformed = await request("/body", 400, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
      });
      assert.equal(malformed.success, false);
      assert.equal(malformed.errorCode, "REQUEST_ERROR");
      assert.equal(malformed.details, null);
      assert.equal(logged.length, 5);
    } finally {
      await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    }
  });

  test(`${format}: built Fastify plugin decorates routes and handles errors`, async () => {
    const { NotFoundError, ValidationError } = toolkit.core;
    const app = Fastify();
    try {
      await app.register(toolkit.fastify.responseToolkit, { logger: () => {} });
      app.get("/success", async (_req, reply) => reply.code(201).success({ id: 1 }));
      app.get("/missing", async () => { throw new NotFoundError("User not found"); });
      app.get("/pagination", async (_req, reply) => reply.paginate([], { page: 1, limit: 10, total: 0 }));
      app.get("/async", async () => { throw new ValidationError("Invalid email", { field: "email" }); });
      app.get("/manual", async (_req, reply) => reply.error("Conflict", 409, "CONFLICT"));
      app.get("/unexpected", async () => { throw new Error("private internal context"); });
      app.post("/schema", {
        schema: { body: { type: "object", required: ["email"], properties: { email: { type: "string" } } } },
      }, async (req, reply) => reply.success(req.body));
      await app.register(async child => {
        child.get("/nested", async (_req, reply) => reply.success(null));
      });
      const success = await app.inject("/success");
      assert.equal(success.statusCode, 201);
      assert.deepEqual(withoutTimestamp(success.json()), { success: true, message: "Success", data: { id: 1 }, meta: null });
      for (const [path, status, message, code, details] of [
        ["/missing", 404, "User not found", "NOT_FOUND"],
        ["/async", 400, "Invalid email", "VALIDATION_ERROR", { field: "email" }],
        ["/manual", 409, "Conflict", "CONFLICT"],
        ["/unexpected", 500, "Internal server error", "INTERNAL_ERROR"],
      ]) {
        const response = await app.inject(path);
        assert.equal(response.statusCode, status);
        assertError(response.json(), message, code, details);
      }
      const pagination = await app.inject("/pagination");
      assert.equal(pagination.statusCode, 200);
      assert.deepEqual(pagination.json(), {
        success: true, data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
      });
      const validation = await app.inject({ method: "POST", url: "/schema", payload: {} });
      assert.equal(validation.statusCode, 400);
      assert.equal(validation.json().errorCode, "VALIDATION_ERROR");
      assert.equal((await app.inject("/nested")).json().success, true);
    } finally {
      await app.close();
    }
  });
}
