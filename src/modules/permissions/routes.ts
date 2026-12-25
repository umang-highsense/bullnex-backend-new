import type { FastifyPluginAsync } from "fastify";
import { IdParamsDto, ListUserPermissionsDto, RolePermissionsDto, UserPermissionsDto } from "./dto";
import { getCatalogue, getMyPermissions, listUserPermissions, getRolePermissions, getUserPermissionRows, saveRolePermissions, saveUserPermissions } from "./service";
import { authenticate } from "../../shared/security/auth.middleware";
import { superAdminOnly } from "../../shared/security/authorize";
import { validate } from "../../shared/http/validate";
import { handle } from "../../shared/http/handle";

export const permissionRoutes: FastifyPluginAsync = async (app) => {
    app.get("/me/permissions", { preHandler: authenticate }, handle(getMyPermissions));

    app.get("/permissions/catalogue", { preHandler: superAdminOnly }, handle(getCatalogue));
    app.get("/roles/:id/permissions", { preHandler: [superAdminOnly, validate(IdParamsDto, "params")] }, handle(getRolePermissions));
    app.put("/roles/:id/permissions", { preHandler: [superAdminOnly, validate({ params: IdParamsDto, body: RolePermissionsDto })] }, handle(saveRolePermissions));
    app.get("/user-permissions", { preHandler: [superAdminOnly, validate(ListUserPermissionsDto, "query")] }, handle(listUserPermissions));
    app.get("/users/:id/permissions", { preHandler: [superAdminOnly, validate(IdParamsDto, "params")] }, handle(getUserPermissionRows));
    app.put("/users/:id/permissions", { preHandler: [superAdminOnly, validate({ params: IdParamsDto, body: UserPermissionsDto })] }, handle(saveUserPermissions));
};
