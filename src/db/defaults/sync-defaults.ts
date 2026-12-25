import type { ModelStatic, Model } from "sequelize";
import { sequelize } from "../initiate";
import { Role, PermissionModule, Permission, User, AdminSetting } from "../models/list";
import defaults from "./default.json";
import { ROLES } from "../../shared/constants/roles";

// Every table in default.json, its model and sync mode. Order matters: parents before children.
// upsert      = insert missing rows, update changed ones (fixed data).
// insert_only = insert missing rows, never touch existing ones (data the admin may change later, e.g. a password).
const TABLES: Record<string, { model: ModelStatic<Model>; mode: "upsert" | "insert_only" }> = {
  roles: { model: Role, mode: "insert_only" },
  permission_modules: { model: PermissionModule, mode: "upsert" },
  permissions: { model: Permission, mode: "upsert" },
  users: { model: User, mode: "insert_only" },
  admin_settings: { model: AdminSetting, mode: "insert_only" },
};

type Row = { id: number;[field: string]: unknown };
export type SyncResult = Record<string, { inserted: number; updated: number; unchanged: number }>;

function validate(data: Record<string, Row[]>) {
  for (const [table, rows] of Object.entries(data)) {
    if (!TABLES[table]) throw new Error(`default.json: unknown table "${table}"`);
    const ids = new Set<number>();
    for (const row of rows) {
      if (!Number.isInteger(row.id) || row.id < 1) throw new Error(`default.json: ${table} has a row without a valid id`);
      if (ids.has(row.id)) throw new Error(`default.json: ${table} has id ${row.id} twice`);
      ids.add(row.id);
    }
  }
}

// Inserts missing rows and updates existing ones, matched on id. Never deletes.
// Only fields present in default.json are written, so runtime fields (e.g. roles.is_active) are kept.
export async function syncDefaults(): Promise<SyncResult> {
  // Roles are defined once in shared/constants/roles.ts; everything else comes from default.json.
  const data = { roles: ROLES, ...defaults } as unknown as Record<string, Row[]>;
  validate(data);
  const result: SyncResult = {};

  await sequelize.transaction(async (transaction) => {
    for (const [table, { model, mode }] of Object.entries(TABLES)) {
      const rows = data[table] ?? [];
      const existing = await model.findAll({ where: { id: rows.map((r) => r.id) }, raw: true, transaction });
      const byId = new Map(existing.map((e: any) => [Number(e.id), e]));
      const stats = { inserted: 0, updated: 0, unchanged: 0 };

      for (const row of rows) {
        const current = byId.get(row.id);
        if (!current) {
          await model.create(row as any, { transaction });
          stats.inserted++;
        } else if (mode === "upsert" && Object.keys(row).some((f) => String(current[f]) !== String(row[f]))) {
          await model.update(row as any, { where: { id: row.id }, transaction });
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      }
      // Rows inserted with fixed ids: move the id counter past them so new rows don't collide.
      if (stats.inserted && (model.getAttributes() as any).id?.autoIncrement) {
        await sequelize.query(`SELECT setval(pg_get_serial_sequence(:table, 'id'), (SELECT MAX(id) FROM ${model.getTableName()}))`, { replacements: { table: String(model.getTableName()) }, transaction });
      }
      result[table] = stats;
    }
  });

  return result;
}
