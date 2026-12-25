import { z } from "zod";
import { CONTENT_WIDTHS, FONT_SIZES, LAYOUTS, THEME_COLORS, THEME_MODES } from "../../shared/constants/user-settings";

// Partial update: send only the settings that changed.
export const UpdateUserSettingsDto = z.object({
    theme_mode: z.enum(THEME_MODES).optional(),
    layout: z.enum(LAYOUTS).optional(),
    theme_color: z.enum(THEME_COLORS).optional(),
    sidebar_collapsed: z.boolean().optional(),
    font_size: z.enum(FONT_SIZES).optional(),
    content_width: z.enum(CONTENT_WIDTHS).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, { message: "Send at least one setting" });

export type UpdateUserSettingsInput = z.infer<typeof UpdateUserSettingsDto>;
