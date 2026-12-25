import { AppError } from "../../shared/errors/appError";
import { HttpStatus } from "../../shared/http/status";
import { getPermissionCatalogue } from "../../shared/security/authorize";
import type { PermissionRowInput } from "./dto";

const ACTION_FLAGS = [["can_view", "has_view", "view"], ["can_create", "has_create", "create"], ["can_edit", "has_edit", "edit"], ["can_delete", "has_delete", "delete"]] as const;

// Validates a permission set before saving: real permission ids, no duplicates, only actions the screen supports.
// Rows with every action off are dropped (no row = no access).
export async function validatePermissionRows(rows: PermissionRowInput[]) {
    const catalogue = new Map((await getPermissionCatalogue()).map((p) => [p.id, p]));
    const seen = new Set<number>();
    for (const row of rows) {
        const screen = catalogue.get(row.permission_id);
        if (!screen) throw new AppError(HttpStatus.BAD_REQUEST, `Invalid permission ${row.permission_id}`, "permissions");
        if (seen.has(row.permission_id)) throw new AppError(HttpStatus.BAD_REQUEST, `Permission ${row.permission_id} is sent twice`, "permissions");
        seen.add(row.permission_id);
        for (const [can, has, action] of ACTION_FLAGS) {
            if (row[can] && !screen[has]) throw new AppError(HttpStatus.BAD_REQUEST, `"${screen.name}" does not support ${action}`, "permissions");
        }
    }
    return rows.filter((r) => r.can_view || r.can_create || r.can_edit || r.can_delete);
}
