import { config } from "./config";
import { applyTimezone } from "./shared/utils/timezone";
import { buildApp } from "./app";
import { queueManager } from "./queues";
import { startHealthPing } from "./shared/utils/health-ping";

applyTimezone();

async function startServer() {
  try {
    const app = await buildApp();
    await app.listen({ port: config.app.port, host: '0.0.0.0' });
    console.log(`🚀 Server running at port ${config.app.port}`);

    await queueManager.startAll({ autoStartOnly: true });
    startHealthPing();
  } catch (err) {
    console.log("❌ Failed to start server", err);
    process.exit(1);
  }
}

startServer();
