import { Role } from "../../db/models/list";
import { ROLES } from "../../shared/constants/roles";

// Creates every role from constants/roles.ts that is missing (matched by id). Existing roles are never changed.
export async function syncRoles() {
    const existing = new Set((await Role.findAll({ attributes: ["id"], raw: true })).map((r) => Number(r.id)));
    const missing = ROLES.filter((r) => !existing.has(r.id));
    if (missing.length) await Role.bulkCreate(missing.map((r) => ({ ...r, is_active: true })) as any);
    return { created: missing.map((r) => r.name), existing: ROLES.length - missing.length };
}
