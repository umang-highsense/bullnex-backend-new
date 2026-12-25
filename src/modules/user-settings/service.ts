import { FastifyRequest } from "fastify";
import { UserSetting } from "../../db/models/list";
import { success } from "../../shared/http/response";
import { getUserSettings } from "../../shared/co.fs";
import type { UpdateUserSettingsInput } from "./dto";

export async function getMySettings(req: FastifyRequest) {
    return success("Settings fetched", await getUserSettings(req.userId));
}

// Saves only the fields sent; the first save creates the row from the defaults.
export async function updateMySettings(req: FastifyRequest) {
    const changes = req.body as UpdateUserSettingsInput;
    const current = await getUserSettings(req.userId);
    const [row] = await UserSetting.upsert({ ...current, ...changes, user_id: req.userId } as any, { conflictFields: ["user_id"] as any });
    return success("Settings saved", await getUserSettings(req.userId, row));
}
