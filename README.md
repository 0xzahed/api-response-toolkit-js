# @0xzahed/api-response-toolkit

[![npm](https://img.shields.io/npm/v/@0xzahed/api-response-toolkit)](https://www.npmjs.com/package/@0xzahed/api-response-toolkit) [![CI](https://github.com/0xzahed/api-response-toolkit-js/actions/workflows/ci.yml/badge.svg)](https://github.com/0xzahed/api-response-toolkit-js/actions) [![license](https://img.shields.io/npm/l/@0xzahed/api-response-toolkit)](LICENSE)

Standardize API responses, error handling, and pagination across your Express or Fastify backend — so every endpoint returns the same predictable JSON shape.

```json
{
  "success": true,
  "message": "User fetched",
  "data": { "id": 1, "name": "Ada" },
  "meta": null,
  "timestamp": "2026-09-06T18:00:00.000Z"
}
```

## Why

Without a convention, every route in a codebase ends up shaping its JSON differently — `{data}`, `{result}`, `{user}`, raw arrays, inconsistent error fields. This makes frontend consumption and error handling unpredictable. This toolkit gives you one shape for success, one shape for errors, and one shape for paginated lists, plus the middleware to enforce it with almost no boilerplate.

## Install

```bash
npm install @0xzahed/api-response-toolkit
```

Express and Fastify are peer dependencies — install whichever framework you use:

```bash
npm install express
# or
npm install fastify
```

## Quick start — Express

```js
import express from "express";
import {
  responseToolkit,
  errorHandler,
  notFoundHandler,
  asyncHandler,
  parsePagination,
  NotFoundError,
} from "@0xzahed/api-response-toolkit/express";

const app = express();
app.use(express.json());
app.use(responseToolkit()); // attaches res.success / res.error / res.paginate

app.get("/users/:id", asyncHandler(async (req, res) => {
  const user = await db.users.find(req.params.id);
  if (!user) throw new NotFoundError("User not found");
  res.success(user, "User fetched");
}));

app.get("/users", asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query); // safe for ?limit=0 or ?page=abc
  const { rows, total } = await db.users.list({ limit, offset });
  res.paginate(rows, { page, limit, total });
}));

app.use(notFoundHandler()); // optional: unknown routes get the same error shape
app.use(errorHandler());    // register LAST — formats thrown errors

app.listen(3000);
```

## Quick start — Fastify

```js
import Fastify from "fastify";
import { responseToolkit, NotFoundError } from "@0xzahed/api-response-toolkit/fastify";

const fastify = Fastify();
await fastify.register(responseToolkit);

fastify.get("/users/:id", async (req, reply) => {
  const user = await db.users.find(req.params.id);
  if (!user) throw new NotFoundError("User not found");
  reply.success(user, "User fetched");
});

fastify.get("/users", async (req, reply) => {
  const { rows, total } = await db.users.list({ page: 1, limit: 20 });
  reply.paginate(rows, { page: 1, limit: 20, total });
});

fastify.listen({ port: 3000 });
```

Fastify's global error handler (registered automatically by the plugin) formats any thrown `AppError` the same way as Express.

By default the error handler logs unexpected errors and 5xx responses only. Expected 4xx errors such as `NotFoundError` are not logged. Pass `logger` to `errorHandler({ logger })` (or the Fastify plugin options) to receive every error.

## Response shapes

**Success** — `success(data, message?, meta?)`
```json
{ "success": true, "message": "Success", "data": {}, "meta": null, "timestamp": "..." }
```

**Error** — `error(message?, statusCode?, errorCode?, details?)`
```json
{ "success": false, "message": "Not found", "errorCode": "NOT_FOUND", "details": null, "timestamp": "..." }
```

**Paginated** — `paginate(data, { page, limit, total })`
```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1, "limit": 20, "total": 87,
    "totalPages": 5, "hasNext": true, "hasPrev": false
  }
}
```

## Error classes

All extend `AppError` and carry a matching `statusCode` and `errorCode`, so `throw`ing them from any route (sync or async, wrapped in `asyncHandler`) results in the correctly formatted error response automatically.

| Class | Status | Code |
|---|---|---|
| `BadRequestError` | 400 | `BAD_REQUEST` |
| `NotFoundError` | 404 | `NOT_FOUND` |
| `ValidationError` | 400 | `VALIDATION_ERROR` |
| `UnauthorizedError` | 401 | `UNAUTHORIZED` |
| `ForbiddenError` | 403 | `FORBIDDEN` |
| `ConflictError` | 409 | `CONFLICT` |
| `UnprocessableEntityError` | 422 | `UNPROCESSABLE_ENTITY` |
| `TooManyRequestsError` | 429 | `TOO_MANY_REQUESTS` |
| `AppError` | custom | custom |

```js
throw new ValidationError("Invalid email", { field: "email" });
throw new AppError("Payment required", 402, "PAYMENT_REQUIRED");
```

## Validation

`validate()` takes a Zod (3.24+), Valibot (1+) or ArkType (2+) schema and returns the parsed value with its type.

```js
import { z } from "zod";
import { validate } from "@0xzahed/api-response-toolkit";

const userSchema = z.object({ email: z.string().email(), age: z.number() });

app.post("/users", asyncHandler(async (req, res) => {
  const body = await validate(userSchema, req.body);
  res.success(await db.users.create(body), "User created");
}));
```

A wrong body is answered with status 400:

```json
{
  "success": false,
  "message": "Validation failed",
  "errorCode": "VALIDATION_ERROR",
  "details": [{ "field": "email", "message": "Invalid email address" }],
  "timestamp": "..."
}
```

Fastify's own schema validation fills `details` in the same shape. A schema error that you throw yourself with `schema.parse()` stays a hidden 500, because it may come from your own data and not from the client.

Unexpected errors (anything that isn't an `AppError`, e.g. a database connection failure) are caught by the global error handler and returned as a generic `500 / INTERNAL_ERROR` with message `"Internal server error"` — the original error message is never leaked to the client. Client errors (4xx) from framework-level failures (e.g. malformed JSON body, schema validation) are surfaced with a `REQUEST_ERROR` or `VALIDATION_ERROR` code and their status preserved.

## API reference

### Core (framework-agnostic)
Import from `"@0xzahed/api-response-toolkit"`:
- `success(data?, message?, meta?)` — `data` is `null` when you leave it out
- `error(message?, statusCode?, errorCode?, details?)`
- `paginate(data, { page, limit, total })` — needs positive whole numbers and throws a `RangeError` otherwise, so read them with `parsePagination`
- `parsePagination(query, { defaultLimit = 20, maxLimit = 100 }?)` — reads `page` and `limit` from `req.query` and returns `{ page, limit, offset }`. It never throws for user input: invalid values become the defaults and a larger limit becomes `maxLimit`
- `validate(schema, value, message?)`
- `AppError`, `BadRequestError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `ConflictError`, `UnprocessableEntityError`, `TooManyRequestsError`

### Express (`@0xzahed/api-response-toolkit/express`)
- `responseToolkit()` — middleware attaching `res.success`, `res.error`, `res.paginate`
- `errorHandler(options?)` — global error-formatting middleware (register last); `options.logger` overrides the default `console.error`
- `notFoundHandler()` — answers unknown routes with the standard 404 error (register after all routes, before `errorHandler`)
- `asyncHandler(fn)` — wraps an async route handler so rejected promises reach `errorHandler` without try/catch

### Fastify (`@0xzahed/api-response-toolkit/fastify`)
- `responseToolkit` — plugin (register with `fastify.register(...)`) attaching `reply.success`, `reply.error`, `reply.paginate`, and a global error handler. Options: `logger`, and `notFound: true` to also format unknown routes

## TypeScript

Fully typed — response shapes, error classes, and framework decorators (`res.success`, `reply.error`, etc.) all have proper type definitions, including augmented `Request`/`Reply` types for Express and Fastify.

## FAQ

**How do I return consistent JSON responses in Express?**
Add the toolkit's middleware and use its response helpers so every route returns `{ success, message, data, meta, timestamp }`.

**How do I centralize error handling in Express or Fastify?**
Throw the toolkit's typed errors from any route and let its error handler turn them into one standard error response.

**Does it support pagination?**
Yes. `parsePagination()` reads `page` and `limit` from the query string, and `paginate()` puts the page metadata in the `pagination` field of the response.

**Will it log every 404 and validation error?**
Not by default. Since 1.1.0 the default logger skips expected 4xx client errors. A custom `logger` still receives every error.

## License

MIT

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).
