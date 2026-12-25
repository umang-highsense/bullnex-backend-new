import { z } from "zod";

export const RoleIdParamsDto = z.object({ id: z.coerce.number().int().positive() });

export const ListRolesDto = z.object({
    page_no: z.coerce.number().int().optional(),
    limit: z.coerce.number().int().optional(),
    search: z.string().trim().max(100).optional(),
    is_active: z.enum(["true", "false"]).optional(),
    has_users: z.enum(["true", "false"]).optional(),
    sort_by: z.enum(["name", "level"]).default("level"),
    sort_dir: z.enum(["asc", "desc"]).default("asc"),
});

export const RenameRoleDto = z.object({ name: z.string().trim().min(2).max(50) });

export type ListRolesInput = z.infer<typeof ListRolesDto>;
export type RenameRoleInput = z.infer<typeof RenameRoleDto>;
