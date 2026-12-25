import type { FastifyPluginAsync } from "fastify";
import { UpdateUserSettingsDto } from "./dto";
import { getMySettings, updateMySettings } from "./service";
import { authenticate } from "../../shared/security/auth.middleware";
import { validate } from "../../shared/http/validate";
import { handle } from "../../shared/http/handle";

// The signed-in user's own theme / layout settings (every user, no permission needed).
export const userSettingsRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", { preHandler: authenticate }, handle(getMySettings));
    app.patch("/", { preHandler: [authenticate, validate(UpdateUserSettingsDto)] }, handle(updateMySettings));
};
