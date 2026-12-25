import { z } from "zod";

export const UpdateAdminSettingsDto = z.object({ default_password: z.string().trim().min(6, "Use at least 6 characters").max(50, "Use at most 50 characters") }).strict();

export type UpdateAdminSettingsInput = z.infer<typeof UpdateAdminSettingsDto>;
