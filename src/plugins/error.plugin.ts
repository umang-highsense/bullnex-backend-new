import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { ZodError } from "zod";

import { AppError } from "../shared/errors/appError";
import { mapDbError } from "../shared/errors/mapDbErrors";
import { HttpStatus } from "../shared/http/status";
import { error, serverError } from "../shared/http/response";

const zodMessage = (e: ZodError) =>
  e.errors
    .map((i) => `${i.path.at(-1)?.toString().replace(/^\w/, (c) => c.toUpperCase())} ${i.message.toLowerCase()}`)
    .join(", ");

export const errorPlugin: FastifyPluginAsync = fp(async (app) => {
  app.setNotFoundHandler((req, reply) =>
    reply.status(HttpStatus.NOT_FOUND).send(error(HttpStatus.NOT_FOUND, "Route not found"))
  );

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof AppError) return reply.status(err.code as number).send(error(err.code, err.message, err.field) as any);

    if (err instanceof ZodError)
      return reply.status(HttpStatus.BAD_REQUEST).send(error(HttpStatus.BAD_REQUEST, zodMessage(err)));

    const db = mapDbError(err);
    if (db) {
      if (db.code >= 500) console.log(`Error:- ${req.method} ${req.url}`, err);
      return reply.status(db.code).send(error(db.code, db.message));
    }

    const status = typeof (err as any).statusCode === "number" ? (err as any).statusCode : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status < 500) return reply.status(status).send(error(status, err.message));

    console.log(`Error:- ${req.method} ${req.url}`, err);
    return reply.status(HttpStatus.INTERNAL_SERVER_ERROR).send(serverError(err));
  });
});
