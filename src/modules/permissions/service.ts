import { FastifyRequest } from "fastify";
import { sequelize } from "../../db/initiate";
import { AssignPermission, PermissionModule, Role, RolePermission, User } from "../../db/models/list";
import { success } from "../../shared/http/response";
import { HttpStatus } from "../../shared/http/status";
import { AppError } from "../../shared/errors/appError";
import { Op, fn, col, type WhereOptions } from "sequelize";
import { copyRolePermissionsToUsers, findPaginated, likePattern } from "../../shared/co.fs";
import { ROLE } from "../../shared/constants/roles";
import { clearPermissionCache, getPermissionCatalogue, getUserPermissions } from "../../shared/security/authorize";
import { validatePermissionRows } from "./co.fs";
import type { ListUserPermissionsInput, RolePermissionsInput, UserPermissionsInput } from "./dto";

const ROW_FIELDS = ["permission_id", "can_view", "can_create", "can_edit", "can_delete"];

// ── GET /permissions/catalogue ── every module and screen, with the actions each screen supports.
export async function getCatalogue() {
    const [modules, screens] = await Promise.all([
        PermissionModule.findAll({ attributes: ["id", "name", "slug"], order: [["sort_order", "ASC"]], raw: true }),
        getPermissionCatalogue(),
    ]);
    return success("Permission catalogue fetched", modules.map((m) => ({ ...m, permissions: screens.filter((s) => s.module_id === m.id) })));
}

// ── GET /roles/:id/permissions ──
export async function getRolePermissions(req: FastifyRequest) {
    const { id } = req.params as { id: number };
    if (!(await Role.findByPk(id, { attributes: ["id"], raw: true }))) throw new AppError(HttpStatus.NOT_FOUND, "Role not found");
    const permissions = await RolePermission.findAll({ where: { role_id: id }, attributes: ROW_FIELDS, raw: true });
    return success("Role permissions fetched", { role_id: id, permissions });
}

// ── PUT /roles/:id/permissions ── apply_to: "new_users" (only users created from now on) or "all_users" (also reset every existing user of the role).
export async function saveRolePermissions(req: FastifyRequest) {
    const { id } = req.params as { id: number };
    const { permissions, apply_to } = req.body as RolePermissionsInput;
    if (id === ROLE.SUPER_ADMIN) throw new AppError(HttpStatus.BAD_REQUEST, "Super Admin always has full access");
    if (!(await Role.findByPk(id, { attributes: ["id"], raw: true }))) throw new AppError(HttpStatus.NOT_FOUND, "Role not found");
    const rows = await validatePermissionRows(permissions);

    let user_ids: number[] = [];
    await sequelize.transaction(async (transaction) => {
        await RolePermission.destroy({ where: { role_id: id }, transaction });
        if (rows.length) await RolePermission.bulkCreate(rows.map((r) => ({ ...r, role_id: id })) as any, { transaction });
        if (apply_to === "all_users") {
            user_ids = (await User.findAll({ where: { role_id: id }, attributes: ["id"], raw: true, transaction })).map((u) => u.id);
            await copyRolePermissionsToUsers(id, user_ids, req.userId, transaction);
        }
    });
    await clearPermissionCache(user_ids);

    return success(apply_to === "all_users" ? `Saved and applied to ${user_ids.length} existing users` : "Saved for new users", { role_id: id, permissions: rows.length, users_updated: user_ids.length });
}

// ── GET /users/:id/permissions ──
export async function getUserPermissionRows(req: FastifyRequest) {
    const { id } = req.params as { id: number };
    const user = await User.findByPk(id, { attributes: ["id", "account_code", "username", "role_id", "is_active"], raw: true });
    if (!user) throw new AppError(HttpStatus.NOT_FOUND, "User not found");
    const [permissions, role] = await Promise.all([
        AssignPermission.findAll({ where: { user_id: id }, attributes: ROW_FIELDS, raw: true }),
        Role.findByPk(user.role_id, { attributes: ["name"], raw: true }),
    ]);
    return success("User permissions fetched", { user: { ...user, role_name: role?.name ?? null }, user_id: id, role_id: user.role_id, permissions });
}

// ── GET /user-permissions ── users with their role and how many screens they can access.
// Search, filters, sort and pagination run in the DB; role names and counts only for the page's rows.
export async function listUserPermissions(req: FastifyRequest) {
    const q = req.query as ListUserPermissionsInput;
    const and: WhereOptions[] = [];
    if (q.search) and.push({ [Op.or]: ["account_code", "username", "email"].map((f) => ({ [f]: { [Op.iLike]: likePattern(q.search!) } })) });
    if (q.role_id) and.push({ role_id: q.role_id });
    if (q.is_active) and.push({ is_active: q.is_active === "true" });

    const page = await findPaginated(User, q, {
        where: and.length ? { [Op.and]: and } : {},
        attributes: ["id", "account_code", "username", "email", "role_id", "is_active", "created_at"],
        order: [[q.sort_by, q.sort_dir.toUpperCase()], ["id", "ASC"]],
        raw: true,
    });
    const ids = page.rows.map((u) => u.id);
    const roleIds = [...new Set(page.rows.map((u) => u.role_id))];
    const [counts, roles] = ids.length
        ? await Promise.all([
            AssignPermission.findAll({ where: { user_id: ids }, attributes: ["user_id", [fn("COUNT", col("id")), "n"]], group: ["user_id"], raw: true }) as Promise<any[]>,
            Role.findAll({ where: { id: roleIds }, attributes: ["id", "name"], raw: true }),
        ])
        : [[], []];
    const screens = new Map(counts.map((c) => [Number(c.user_id), Number(c.n)]));
    const roleName = new Map(roles.map((r) => [Number(r.id), r.name]));
    const rows = page.rows.map((u) => ({ ...u, role_name: roleName.get(Number(u.role_id)) ?? null, permissions: screens.get(Number(u.id)) ?? 0 }));
    return success("Users fetched", { ...page, rows });
}

// ── PUT /users/:id/permissions ── replaces this one user's permissions.
export async function saveUserPermissions(req: FastifyRequest) {
    const { id } = req.params as { id: number };
    const { permissions } = req.body as UserPermissionsInput;
    const user = await User.findByPk(id, { attributes: ["id", "role_id"], raw: true });
    if (!user) throw new AppError(HttpStatus.NOT_FOUND, "User not found");
    if (user.role_id === ROLE.SUPER_ADMIN) throw new AppError(HttpStatus.BAD_REQUEST, "Super Admin always has full access");
    const rows = await validatePermissionRows(permissions);

    await sequelize.transaction(async (transaction) => {
        await AssignPermission.destroy({ where: { user_id: id }, transaction });
        if (rows.length) await AssignPermission.bulkCreate(rows.map((r) => ({ ...r, user_id: id, created_by: req.userId })) as any, { transaction });
    });
    await clearPermissionCache([id]);

    return success("User permissions saved", { user_id: id, permissions: rows.length });
}

// ── GET /me/permissions ── the logged-in user's permissions, for the frontend menu and buttons.
export async function getMyPermissions(req: FastifyRequest) {
    const is_super_admin = req.roleId === ROLE.SUPER_ADMIN;
    const catalogue = await getPermissionCatalogue();
    const mine = is_super_admin ? {} : await getUserPermissions(req.userId);
    const permissions = catalogue
        .map((p) => {
            const a = is_super_admin ? { view: p.has_view, create: p.has_create, edit: p.has_edit, delete: p.has_delete } : mine[p.id];
            return a ? { permission_id: p.id, slug: p.slug, can_view: a.view, can_create: a.create, can_edit: a.edit, can_delete: a.delete } : null;
        })
        .filter(Boolean);
    return success("My permissions fetched", { role_id: req.roleId, is_super_admin, permissions });
}
