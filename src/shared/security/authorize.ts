import type { FastifyRequest } from "fastify";
import { config } from "../../config";
import { AssignPermission, Permission } from "../../db/models/list";
import { AppError } from "../errors/appError";
import { HttpStatus } from "../http/status";
import { getRedis } from "../redis/redis";
import { authenticate } from "./auth.middleware";
import { ROLE } from "../constants/roles";
import defaults from "../../db/defaults/default.json";

export const ACTIONS = ["view", "create", "edit", "delete"] as const;
export type Action = (typeof ACTIONS)[number];

// One user's permissions: permission_id -> allowed actions.
export type UserPermissionMap = Record<number, { view: boolean; create: boolean; edit: boolean; delete: boolean }>;

const PERMISSION_ID_BY_SLUG = new Map(defaults.permissions.map((p) => [p.slug, p.id]));
const CACHE_TTL_SECONDS = 600;
const cacheKey = (user_id: number) => `${config.queue.prefix}:perm:user:${user_id}`;

// Cached in Redis; read from the DB when the cache is empty or Redis is down.
export async function getUserPermissions(user_id: number): Promise<UserPermissionMap> {
  const redis = getRedis();
  const redisUp = redis.status === "ready";
  if (redisUp) {
    const cached = await redis.get(cacheKey(user_id)).catch(() => null);
    if (cached) return JSON.parse(cached);
  }
  const rows = await AssignPermission.findAll({ where: { user_id }, attributes: ["permission_id", "can_view", "can_create", "can_edit", "can_delete"], raw: true });
  const map: UserPermissionMap = {};
  for (const r of rows) map[r.permission_id] = { view: r.can_view, create: r.can_create, edit: r.can_edit, delete: r.can_delete };
  if (redisUp) await redis.set(cacheKey(user_id), JSON.stringify(map), "EX", CACHE_TTL_SECONDS).catch(() => {});
  return map;
}

// Call after any change to these users' permissions.
export async function clearPermissionCache(user_ids: number[]) {
  const redis = getRedis();
  if (!user_ids.length || redis.status !== "ready") return;
  for (let i = 0; i < user_ids.length; i += 500) await redis.del(...user_ids.slice(i, i + 500).map(cacheKey)).catch(() => {});
}

// preHandler: logged in + allowed to do `action` on the screen `slug` (from default.json). Super Admin always passes.
// An unknown slug stops the server at start, so a typo can never leave a route open.
export function authorize(slug: string, action: Action) {
  const permission_id = PERMISSION_ID_BY_SLUG.get(slug);
  if (!permission_id) throw new Error(`authorize(): unknown permission "${slug}"`);
  return async (req: FastifyRequest) => {
    await authenticate(req);
    if (req.roleId === ROLE.SUPER_ADMIN) return;
    const permissions = await getUserPermissions(req.userId);
    if (!permissions[permission_id]?.[action]) throw new AppError(HttpStatus.FORBIDDEN, "Access Denied");
  };
}

// preHandler: Super Admin only.
export async function superAdminOnly(req: FastifyRequest) {
  await authenticate(req);
  if (req.roleId !== ROLE.SUPER_ADMIN) throw new AppError(HttpStatus.FORBIDDEN, "Access Denied");
}

// Every screen with the actions it supports (used to validate saves and to build the permission tree).
export async function getPermissionCatalogue() {
  return Permission.findAll({ attributes: ["id", "module_id", "name", "slug", "sort_order", "has_view", "has_create", "has_edit", "has_delete"], order: [["module_id", "ASC"], ["sort_order", "ASC"]], raw: true });
}
