import type { FastifyRequest } from "fastify";
import type { Attributes, FindOptions, Model, ModelStatic, Transaction } from "sequelize";
import { AssignPermission, RolePermission, UserSetting } from "../db/models/list";
import { DEFAULT_USER_SETTINGS, USER_SETTING_FIELDS, type UserSettingsValues } from "./constants/user-settings";

// Global helpers used by 2+ modules. Module-only helpers live in modules/<module>/co.fs.ts.
export function getClientFields(req: FastifyRequest) {
    const ci = req.clientInfo;
    return {
        ip_address: ci?.ipv4 || ci?.ip || null,
        device: ci?.device?.vendor ? `${ci.device.vendor} ${ci.device.model || ""}`.trim() : ci?.device?.type || null,
        os: ci?.os?.name ? `${ci.os.name} ${ci.os.version || ""}`.trim() : null,
        browser: ci?.browser?.name ? `${ci.browser.name} ${ci.browser.version || ""}`.trim() : null,
    };
}

export function toPublicUser<T extends { password_hash?: unknown }>(user: T): Omit<T, "password_hash"> {
    const { password_hash, ...rest } = user;
    return rest;
}

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

// Pagination input: page_no + limit (GET: query params, POST: body). Invalid/missing -> defaults; limit capped at 100.
export function getPagination(params: { page_no?: unknown; limit?: unknown } = {}) {
    const page = Number(params.page_no);
    const size = Number(params.limit);
    const page_no = Number.isInteger(page) && page >= 1 ? page : 1;
    const limit = !Number.isInteger(size) || size < 1 ? DEFAULT_LIMIT : size >= MAX_LIMIT ? MAX_LIMIT : size;
    return { page_no, limit, offset: (page_no - 1) * limit };
}

// Paginated list for any model: counts first, moves page_no to the last page if it is past the end, then fetches.
// Returns the page_no and limit actually used, so the frontend can correct its own (e.g. asked 1000, got 100).
export async function findPaginated<M extends Model>(
    model: ModelStatic<M>,
    params: { page_no?: unknown; limit?: unknown },
    options: Omit<FindOptions<Attributes<M>>, "limit" | "offset"> = {}
) {
    const { page_no: asked, limit } = getPagination(params);
    const count = Number(await model.count({ where: options.where, include: options.include, distinct: true } as any));
    const last_page = Math.max(1, Math.ceil(count / limit));
    const page_no = Math.min(asked, last_page);
    const rows = count ? await model.findAll({ ...options, limit, offset: (page_no - 1) * limit }) : [];
    return { count, page_no, limit, rows };
}

// Replaces these users' permissions with an exact copy of their role's permissions (user creation, "apply to all").
export async function copyRolePermissionsToUsers(role_id: number, user_ids: number[], created_by: number | null, transaction: Transaction) {
    if (!user_ids.length) return;
    const defaults = await RolePermission.findAll({ where: { role_id }, attributes: ["permission_id", "can_view", "can_create", "can_edit", "can_delete"], raw: true, transaction });
    await AssignPermission.destroy({ where: { user_id: user_ids }, transaction });
    const rows = user_ids.flatMap((user_id) => defaults.map((d) => ({ ...d, user_id, created_by })));
    for (let i = 0; i < rows.length; i += 1000) await AssignPermission.bulkCreate(rows.slice(i, i + 1000) as any, { transaction });
}

// Search text -> ILIKE pattern "%text%", with %, _ and \ escaped so they match literally.
export function likePattern(search: string) {
    return `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// A user's theme / layout settings: their saved row, or the defaults when they never saved any.
export async function getUserSettings(user_id: number, row?: UserSetting | null): Promise<UserSettingsValues> {
    const saved = row ?? (await UserSetting.findOne({ where: { user_id }, attributes: USER_SETTING_FIELDS, raw: true }));
    if (!saved) return { ...DEFAULT_USER_SETTINGS };
    const plain = "get" in saved && typeof saved.get === "function" ? saved.get({ plain: true }) : saved;
    return Object.fromEntries(USER_SETTING_FIELDS.map((f) => [f, (plain as any)[f] ?? DEFAULT_USER_SETTINGS[f]])) as unknown as UserSettingsValues;
}
