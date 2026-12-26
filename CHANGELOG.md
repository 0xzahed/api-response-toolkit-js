# Changelog

## 1.3.0 - 2026-12-26

Added

- `parsePagination(req.query)` returns a safe `{ page, limit, offset }`. Before, `?limit=0` or `?page=abc` passed on to `paginate()` ended in a 500 error.

Fixed

- `success()` without data, as in `res.success()`, answers `"data": null`. The field was missing from the JSON.

## 1.2.0 - 2026-12-23

Added

- `validate(schema, value)`: checks a value with a Zod, Valibot or ArkType schema and throws a `ValidationError` that lists every wrong field.
- Fastify schema errors now fill `details` with `[{ field, message }]`. It was always `null`.
- `notFoundHandler()` for Express, and the `notFound: true` option for the Fastify plugin, answer unknown routes in the standard error shape.
- `BadRequestError` (400), `UnprocessableEntityError` (422) and `TooManyRequestsError` (429).

Fixed

- TypeScript projects that compile to CommonJS with `module: node16` can import the package (error TS1479).
- TypeScript projects with the older `"moduleResolution": "node"` setting find the types of `/express` and `/fastify`.
- The build targets Node 18, as `engines` promises.
- README: pagination data is in the `pagination` field, not in `meta`.

## 1.1.1 - 2026-12-12

- Better npm discoverability: clearer description, more accurate keywords, README FAQ, and an `llms.txt` summary for AI assistants. No code changes.

## 1.1.0

- The default error logger no longer prints stack traces for expected 4xx errors (NotFoundError, ValidationError and similar). Unexpected errors and 5xx are still logged. A custom `logger` option still receives every error.

## 1.0.4

- Package metadata now points to the JavaScript repository (api-response-toolkit-js). No code changes.

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-09-07

### Added
- `success(data, message?, meta?)` helper returning `{ success, message, data, meta, timestamp }`.
- `error(message?, statusCode?, errorCode?, details?)` helper returning `{ success, message, errorCode, details, timestamp }`.
- `paginate(data, { page, limit, total })` helper returning `{ success, data, pagination: { page, limit, total, totalPages, hasNext, hasPrev } }`.
- Custom error classes: `AppError` (base), `NotFoundError` (404), `ValidationError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `ConflictError` (409).
- Express middleware: `responseToolkit()` (attaches `res.success` / `res.error` / `res.paginate`), `errorHandler()` (global error formatter), `asyncHandler()` (forwards async errors to `next()`).
- Fastify plugin: `responseToolkit` (attaches `reply.success` / `reply.error` / `reply.paginate` + global error handler via `fastify.setErrorHandler`).
- Dual CJS/ESM build via tsup with subpath exports (`./express`, `./fastify`).
- Full TypeScript declarations, including module augmentation for Express `Response` and Fastify `FastifyReply`.
- Vitest unit tests for helpers and error classes (defaults, edge cases, `instanceof` chain).
- End-to-end smoke tests against the built dist for both Express and Fastify, in both ESM and CJS.
- GitHub Actions CI (build + test + smoke + typecheck on Node 18/20/22) and publish workflow.
- MIT license, README with installation and usage examples for both frameworks.

### Security
- Unexpected (non-`AppError`) errors are normalized to a generic `500 / INTERNAL_ERROR` with message `"Internal server error"` — the original error message is never leaked to clients.
- Framework-level client errors (malformed JSON body, schema validation failures) preserve their 4xx status with `VALIDATION_ERROR` / `REQUEST_ERROR` codes.

[1.0.0]: https://github.com/0xzahed/api-response-toolkit/releases/tag/v1.0.0
