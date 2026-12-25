import "reflect-metadata";
import { Sequelize } from "sequelize-typescript";
import pg from "pg";
import { config } from "../config";
import { now } from "../shared/utils/timezone";

import { User, LoginHistory, LoginSession, UserSetting, AdminSetting, Role, PermissionModule, Permission, AssignPermission, RolePermission } from "./models/list";

// BIGINT ids come back from pg as strings by default; read them as numbers.
pg.types.setTypeParser(20, (v) => Number(v));

export const sequelize = new Sequelize({
  host: config.database.host,
  port: config.database.port || 5432,
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  dialect: "postgres",
  // DB session in IST: NOW(), timestamps and reads are IST.
  timezone: config.app.timezone,
  dialectOptions: {
    ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
  },
  logging: false,
  models: [User, LoginHistory, LoginSession, UserSetting, AdminSetting, Role, PermissionModule, Permission, AssignPermission, RolePermission],
});

export async function initDb() {
  try {
    await sequelize.authenticate();
    await sequelize.query(`SELECT set_config('TimeZone', :timezone, false)`, { replacements: { timezone: config.app.timezone } });
    console.log(`✅ Database connected successfully with timezone ${config.app.timezone} (${now().format("HH:mm:ss")})`);
    
    await sequelize.sync({ alter: true });
    console.log("✅ Database synced successfully");
  } catch (err) {
    console.log("❌ Database connection failed", err);
    process.exit(1);
  }
}

export async function closeDb() {
  await sequelize.close();
  console.log("🛑 Database connection closed");
}
