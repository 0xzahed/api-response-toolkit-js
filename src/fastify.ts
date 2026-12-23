import type { FastifyPluginCallback, FastifyReply } from "fastify";
import fp from "fastify-plugin";
import { NotFoundError } from "./errors";
import { success, error, paginate, type PaginationInput } from "./helpers";
import { isExpectedClientError, normalizeError } from "./normalize-error";

declare module "fastify" {
  interface FastifyReply {
    success: <T = unknown>(data: T, message?: string, meta?: Record<string, unknown>) => this;
    error: (message?: string, statusCode?: number, errorCode?: string, details?: unknown) => this;
    paginate: <T = unknown>(data: T, pagination: PaginationInput) => this;
  }
}

export interface ResponseToolkitOptions {
  logger?: (err: unknown) => void;
  /** Also answer unknown routes with the standard 404 error. Leave it off if you call setNotFoundHandler yourself. Default false. */
  notFound?: boolean;
}

const plugin: FastifyPluginCallback<ResponseToolkitOptions> = (fastify, opts, done) => {
  // Without a custom logger, expected 4xx errors are not logged; unexpected errors and 5xx are.
  const log = opts.logger ?? ((err: unknown) => { if (!isExpectedClientError(err)) fastify.log.error(err); });

  fastify.decorateReply("success", function (this: FastifyReply, data, message, meta) {
    return this.send(success(data, message, meta));
  });

  fastify.decorateReply("error", function (
    this: FastifyReply,
    message,
    statusCode = 500,
    errorCode = "INTERNAL_ERROR",
    details
  ) {
    const body = error(message, statusCode, errorCode, details);
    return this.status(statusCode).send(body);
  });

  fastify.decorateReply("paginate", function (this: FastifyReply, data, pagination) {
    return this.send(paginate(data, pagination));
  });

  fastify.setErrorHandler((err, _req, reply) => {
    log(err);
    const { statusCode, body } = normalizeError(err);
    reply.status(statusCode).send(body);
  });

  if (opts.notFound) {
    fastify.setNotFoundHandler((req, reply) => {
      const { statusCode, body } = normalizeError(new NotFoundError(`Route ${req.method} ${req.url.split("?")[0]} not found`));
      reply.status(statusCode).send(body);
    });
  }

  done();
};

/**
 * Fastify plugin that attaches reply.success(), reply.error(), and
 * reply.paginate(), plus a global error handler for AppError instances.
 *
 * Usage: fastify.register(responseToolkit)
 */
export const responseToolkit = fp(plugin, {
  name: "api-response-toolkit",
  fastify: "4.x || 5.x",
});
