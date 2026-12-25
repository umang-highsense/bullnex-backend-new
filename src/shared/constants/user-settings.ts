// Allowed values + defaults for each user's look-and-feel settings (theme, layout, colours...).
export const THEME_MODES = ["light", "dark", "system"] as const;
export const LAYOUTS = ["vertical", "horizontal"] as const;
export const THEME_COLORS = ["blue", "indigo", "violet", "fuchsia", "cyan", "teal", "orange", "slate"] as const;
export const FONT_SIZES = ["sm", "md", "lg"] as const;
export const CONTENT_WIDTHS = ["boxed", "full"] as const;

export interface UserSettingsValues {
    theme_mode: (typeof THEME_MODES)[number];
    layout: (typeof LAYOUTS)[number];
    theme_color: (typeof THEME_COLORS)[number];
    sidebar_collapsed: boolean;
    font_size: (typeof FONT_SIZES)[number];
    content_width: (typeof CONTENT_WIDTHS)[number];
}

// Used until the user saves their own settings (no row yet).
export const DEFAULT_USER_SETTINGS: UserSettingsValues = { theme_mode: "dark", layout: "vertical", theme_color: "blue", sidebar_collapsed: false, font_size: "md", content_width: "boxed" };

export const USER_SETTING_FIELDS = Object.keys(DEFAULT_USER_SETTINGS) as (keyof UserSettingsValues)[];
