import { FastifyRequest } from "fastify";
import { Op, fn, col, literal, type WhereOptions } from "sequelize";
import { Role, RolePermission, User } from "../../db/models/list";
import { success } from "../../shared/http/response";
import { HttpStatus } from "../../shared/http/status";
import { AppError } from "../../shared/errors/appError";
import { ROLE } from "../../shared/constants/roles";
import { findPaginated, likePattern } from "../../shared/co.fs";
import { syncRoles } from "./co.fs";
import type { ListRolesInput, RenameRoleInput } from "./dto";

// ── GET /roles ── search, filters, sort and pagination in the DB; user / permission counts for the page's rows only.
export async function listRoles(req: FastifyRequest) {
    const q = req.query as ListRolesInput;
    const where: WhereOptions = {};
    const and: WhereOptions[] = [];
    if (q.search) and.push({ [Op.or]: [{ name: { [Op.iLike]: likePattern(q.search) } }, { slug: { [Op.iLike]: likePattern(q.search) } }] });
    if (q.is_active) and.push({ is_active: q.is_active === "true" });
    if (q.has_users) and.push({ id: { [q.has_users === "true" ? Op.in : Op.notIn]: literal("(SELECT DISTINCT role_id FROM users)") } });
    if (and.length) Object.assign(where, { [Op.and]: and });

    const page = await findPaginated(Role, q, {
        where,
        attributes: ["id", "name", "slug", "level", "is_active"],
        order: [[q.sort_by, q.sort_dir.toUpperCase()], ["id", "ASC"]],
        raw: true,
    });
    const ids = page.rows.map((r) => r.id);
    const [users, permissions] = ids.length
        ? await Promise.all([
            User.findAll({ where: { role_id: ids }, attributes: ["role_id", [fn("COUNT", col("id")), "n"]], group: ["role_id"], raw: true }) as Promise<any[]>,
            RolePermission.findAll({ where: { role_id: ids }, attributes: ["role_id", [fn("COUNT", col("id")), "n"]], group: ["role_id"], raw: true }) as Promise<any[]>,
        ])
        : [[], []];
    const count = (rows: any[]) => new Map(rows.map((c) => [Number(c.role_id), Number(c.n)]));
    const usersByRole = count(users), permissionsByRole = count(permissions);
    const rows = page.rows.map((r) => ({ ...r, users: usersByRole.get(Number(r.id)) ?? 0, permissions: permissionsByRole.get(Number(r.id)) ?? 0 }));
    return success("Roles fetched", { ...page, rows });
}

// ── PATCH /roles/:id ── only the name can change (slug, level and id are fixed).
export async function renameRole(req: FastifyRequest) {
    const { id } = req.params as { id: number };
    const { name } = req.body as RenameRoleInput;
    if (id === ROLE.SUPER_ADMIN) throw new AppError(HttpStatus.BAD_REQUEST, "Super Admin role can't be edited");
    if (!(await Role.findByPk(id, { attributes: ["id"], raw: true }))) throw new AppError(HttpStatus.NOT_FOUND, "Role not found");
    const taken = await Role.findOne({ where: { id: { [Op.ne]: id }, name: { [Op.iLike]: name } }, attributes: ["id"], raw: true });
    if (taken) throw new AppError(HttpStatus.BAD_REQUEST, "A role with this name already exists", "name");
    await Role.update({ name }, { where: { id } });
    return success("Role renamed", { id, name });
}

// ── POST /roles/sync ── creates missing roles from constants/roles.ts; existing ones are left as they are.
export async function syncRolesHandler() {
    const result = await syncRoles();
    return success(result.created.length ? `Created ${result.created.length} missing role(s)` : "All roles already exist", result);
}
