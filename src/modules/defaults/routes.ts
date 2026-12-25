import type { FastifyPluginAsync } from "fastify";
import { syncDefaultData } from "./service";
import { superAdminOnly } from "../../shared/security/authorize";
import { handle } from "../../shared/http/handle";

export const defaultsRoutes: FastifyPluginAsync = async (app) => {
    app.post("/sync", { preHandler: superAdminOnly }, handle(syncDefaultData));
};
