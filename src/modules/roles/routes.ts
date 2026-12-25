import type { FastifyPluginAsync } from "fastify";
import { ListRolesDto, RenameRoleDto, RoleIdParamsDto } from "./dto";
import { listRoles, renameRole, syncRolesHandler } from "./service";
import { superAdminOnly } from "../../shared/security/authorize";
import { validate } from "../../shared/http/validate";
import { handle } from "../../shared/http/handle";

// Fixed roles: no create or delete. Super Admin can rename a role and re-create missing ones.
export const roleRoutes: FastifyPluginAsync = async (app) => {
    app.get("/", { preHandler: [superAdminOnly, validate(ListRolesDto, "query")] }, handle(listRoles));
    app.post("/sync", { preHandler: superAdminOnly }, handle(syncRolesHandler));
    app.patch("/:id", { preHandler: [superAdminOnly, validate({ params: RoleIdParamsDto, body: RenameRoleDto })] }, handle(renameRole));
};
