import { AdminSetting } from "../../db/models/list";
import { AppError } from "../../shared/errors/appError";
import { HttpStatus } from "../../shared/http/status";

// The single admin settings row (id 1, created by POST /api/defaults/sync).
export const ADMIN_SETTING_ID = 1;

export async function getAdminSettingRow() {
    const row = await AdminSetting.findByPk(ADMIN_SETTING_ID);
    if (!row) throw new AppError(HttpStatus.NOT_FOUND, "Admin settings not found. Run the defaults sync.");
    return row;
}

// What the Settings page shows. The hash never leaves the server.
export const toAdminSettingsResponse = (row: AdminSetting) => ({ default_password: row.default_password });
