import { syncDefaults } from "../../db/defaults/sync-defaults";
import { success } from "../../shared/http/response";

export async function syncDefaultData() {
    return success("Default data synced", await syncDefaults());
}
