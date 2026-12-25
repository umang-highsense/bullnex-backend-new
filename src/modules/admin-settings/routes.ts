import type { FastifyPluginAsync } from "fastify";
import { UpdateAdminSettingsDto } from "./dto";
import { getAdminSettings, updateAdminSettings } from "./service";
import { superAdminOnly } from "../../shared/security/authorize";
import { validate } from "../../shared/http/validate";
import { handle } from "../../shared/http/handle";

// System settings (default password for user accounts). Super Admin only.
export const adminSettingsRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", { preHandler: superAdminOnly }, handle(getAdminSettings));
    app.patch("/", { preHandler: [superAdminOnly, validate(UpdateAdminSettingsDto)] }, handle(updateAdminSettings));
};
