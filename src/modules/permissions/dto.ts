import { z } from "zod";

export const IdParamsDto = z.object({ id: z.coerce.number().int().positive() });

export const ListUserPermissionsDto = z.object({
    page_no: z.coerce.number().int().optional(),
    limit: z.coerce.number().int().optional(),
    search: z.string().trim().max(100).optional(),
    role_id: z.coerce.number().int().min(1).max(7).optional(),
    is_active: z.enum(["true", "false"]).optional(),
    sort_by: z.enum(["account_code", "username", "created_at"]).default("account_code"),
    sort_dir: z.enum(["asc", "desc"]).default("asc"),
});

export const PermissionRowDto = z.object({
    permission_id: z.number().int().positive(),
    can_view: z.boolean().default(false),
    can_create: z.boolean().default(false),
    can_edit: z.boolean().default(false),
    can_delete: z.boolean().default(false),
});

export const UserPermissionsDto = z.object({
    permissions: z.array(PermissionRowDto).max(500),
});

export const RolePermissionsDto = z.object({
    permissions: z.array(PermissionRowDto).max(500),
    apply_to: z.enum(["new_users", "all_users"]),
});

export type ListUserPermissionsInput = z.infer<typeof ListUserPermissionsDto>;
export type PermissionRowInput = z.infer<typeof PermissionRowDto>;
export type UserPermissionsInput = z.infer<typeof UserPermissionsDto>;
export type RolePermissionsInput = z.infer<typeof RolePermissionsDto>;
