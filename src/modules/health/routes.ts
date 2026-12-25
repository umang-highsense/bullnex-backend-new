import type { FastifyPluginAsync } from "fastify";
import { success } from "../../shared/http/response";
import { now } from "../../shared/utils/timezone";

// Public liveness check (no auth): used by the self health-ping and by uptime monitors.
export const healthRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", async () => success("OK", { status: "ok", time: now().format("DD-MM-YYYY HH:mm:ss"), uptime_seconds: Math.round(process.uptime()) }));
};
