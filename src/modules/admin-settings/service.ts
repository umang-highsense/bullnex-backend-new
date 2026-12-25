import { FastifyRequest } from "fastify";
import { success } from "../../shared/http/response";
import { hashPassword } from "../../shared/security/password";
import { getAdminSettingRow, toAdminSettingsResponse } from "./co.fs";
import type { UpdateAdminSettingsInput } from "./dto";

export async function getAdminSettings() {
    return success("Settings fetched", toAdminSettingsResponse(await getAdminSettingRow()));
}

// Saves the plain default password and its bcrypt hash together, so they always match.
export async function updateAdminSettings(req: FastifyRequest) {
    const { default_password } = req.body as UpdateAdminSettingsInput;
    const row = await getAdminSettingRow();
    await row.update({ default_password, default_password_hash: await hashPassword(default_password) });
    return success("Settings saved", toAdminSettingsResponse(row));
}
