import express from "express";
import Fastify from "fastify";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { errorHandler, notFoundHandler, responseToolkit, asyncHandler } from "../src/express";
import { responseToolkit as fastifyToolkit } from "../src/fastify";
import { BadRequestError, TooManyRequestsError, UnprocessableEntityError, ValidationError, validate } from "../src/index";

const zodUser = z.object({ email: z.string().email(), address: z.object({ city: z.string() }), age: z.coerce.number() });

describe("validate()", () => {
  it("returns the parsed output with its type", async () => {
    const user = await validate(zodUser, { email: "a@b.co", address: { city: "Dhaka" }, age: "30" });
    const age: number = user.age;
    expect(age).toBe(30);
  });
  it("lists every wrong field for Zod", async () => {
    const err = await validate(zodUser, { email: "x", address: {}, age: 1 }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ValidationError);
    expect(err).toMatchObject({ statusCode: 400, errorCode: "VALIDATION_ERROR", message: "Validation failed" });
    expect((err as ValidationError).details).toEqual([
      { field: "email", message: expect.any(String) },
      { field: "address.city", message: expect.any(String) },
    ]);
  });
  it("works with Valibot, whose path items are objects", async () => {
    const schema = v.object({ tags: v.array(v.string()) });
    await expect(validate(schema, { tags: ["a", 1] }, "Bad tags")).rejects.toMatchObject({ message: "Bad tags", details: [{ field: "tags.1" }] });
  });
  it("uses an empty field when the whole value is wrong", async () => {
    await expect(validate(zodUser, null)).rejects.toMatchObject({ details: [{ field: "" }] });
  });
});

describe("new error classes", () => {
  it.each([
    [new BadRequestError(), 400, "BAD_REQUEST"],
    [new UnprocessableEntityError(), 422, "UNPROCESSABLE_ENTITY"],
    [new TooManyRequestsError(), 429, "TOO_MANY_REQUESTS"],
  ])("%s", (err, statusCode, errorCode) => expect(err).toMatchObject({ statusCode, errorCode }));
});

describe("Express", () => {
  let server: Server | undefined;
  afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));
  const start = async (app: express.Express) => {
    server = app.listen(0, "127.0.0.1");
    await new Promise((r) => server!.once("listening", r));
    return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
  };

  it("formats unknown routes and schema errors", async () => {
    const app = express();
    app.use(express.json(), responseToolkit());
    app.post("/users", asyncHandler(async (req, res) => { res.success(await validate(zodUser, req.body)); }));
    app.use(notFoundHandler());
    app.use(errorHandler());
    const base = await start(app);
    const missing = await fetch(`${base}/nope?token=secret`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ success: false, errorCode: "NOT_FOUND", message: "Route GET /nope not found" });
    const bad = await fetch(`${base}/users`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { details: unknown[] }).details).toHaveLength(3);
  });
  it("still hides a schema error that the app did not ask for", async () => {
    const app = express();
    app.get("/", () => { zodUser.parse({}); });
    app.use(errorHandler({ logger: vi.fn() }));
    const res = await fetch(await start(app));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ message: "Internal server error", details: null });
  });
});

describe("Fastify", () => {
  const schema = {
    body: {
      type: "object", required: ["email"],
      properties: { email: { type: "string" }, address: { type: "object", properties: { zip: { type: "integer" } } } },
    },
  };
  it("lists the wrong fields of a schema error", async () => {
    const app = Fastify({ ajv: { customOptions: { allErrors: true, coerceTypes: false } } });
    await app.register(fastifyToolkit);
    app.post("/users", { schema }, async (_req, reply) => reply.success(null));
    const res = await app.inject({ method: "POST", url: "/users", payload: { address: { zip: "x" } } });
    expect(res.json()).toMatchObject({ errorCode: "VALIDATION_ERROR" });
    expect(res.json().details).toEqual([
      { field: "email", message: expect.stringContaining("required") },
      { field: "address.zip", message: "must be integer" },
    ]);
    await app.close();
  });
  it("formats unknown routes only when asked", async () => {
    const on = Fastify();
    await on.register(fastifyToolkit, { notFound: true });
    expect((await on.inject("/nope?token=secret")).json()).toMatchObject({ success: false, errorCode: "NOT_FOUND", message: "Route GET /nope not found" });
    const off = Fastify();
    await off.register(fastifyToolkit);
    off.setNotFoundHandler((_req, reply) => void reply.status(404).send({ own: true }));
    expect((await off.inject("/nope")).json()).toEqual({ own: true });
    await Promise.all([on.close(), off.close()]);
  });
});
