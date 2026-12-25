import type { FastifyReply, FastifyRequest } from "fastify";
import type { SuccessResponse } from "./response";

export function handle<T>(service: (req: FastifyRequest) => Promise<SuccessResponse<T>>) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const result = await service(req);
    return reply.status(result.success.code).send(result);
  };
}
