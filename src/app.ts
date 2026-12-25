import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { STORAGE_DIR, STORAGE_URL_PREFIX } from "./shared/upload/storage";

import { errorPlugin } from "./plugins/error.plugin";
import { clientInfoPlugin } from "./plugins/client-info.plugin";

import { closeDb, initDb } from "./db/initiate";
import { syncDefaults } from "./db/defaults/sync-defaults";

import { queueManager } from "./queues";
import { closeRedisConnections, initRedis } from "./shared/redis/redis";

import { authRoutes } from "./modules/auth/routes";
import { defaultsRoutes } from "./modules/defaults/routes";
import { permissionRoutes } from "./modules/permissions/routes";
import { roleRoutes } from "./modules/roles/routes";
import { userSettingsRoutes } from "./modules/user-settings/routes";
import { adminSettingsRoutes } from "./modules/admin-settings/routes";
import { healthRoutes } from "./modules/health/routes";

export async function buildApp() {
  await initDb();
  // Default data (roles, permissions, Super Admin) always present: missing rows are added on every start.
  const defaults = await syncDefaults();
  console.log("✅ Default data synced", Object.entries(defaults).map(([t, r]) => `${t} +${r.inserted}/~${r.updated}`).join(", "));
  await initRedis();

  const app = Fastify({
    logger: false,
    trustProxy: true,
  });

  app.register(clientInfoPlugin);

  let shuttingDown = false;
  // Shutdown order: stop requests -> finish running jobs -> close queues, Redis, DB.
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await app.close();
    } finally {
      await queueManager.closeAll().catch((err) => console.log("Error:- closing queues", err));
      await closeRedisConnections().catch(() => { });
      await closeDb().catch(() => { });
      process.exit(0);
    }
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  app.register(cors, {
    origin: true,
    credentials: true,
  });

  app.register(multipart, { limits: { fileSize: 50 * 1024 * 1024 } });

  app.register(fastifyStatic, {
    root: STORAGE_DIR,
    prefix: STORAGE_URL_PREFIX,
    decorateReply: false,
  });

  app.register(errorPlugin);
  app.register(healthRoutes, { prefix: "/health" });
  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(defaultsRoutes, { prefix: "/api/defaults" });
  app.register(roleRoutes, { prefix: "/api/roles" });
  app.register(permissionRoutes, { prefix: "/api" });
  app.register(userSettingsRoutes, { prefix: "/api/user-settings" });
  app.register(adminSettingsRoutes, { prefix: "/api/admin-settings" });

  return app;
}