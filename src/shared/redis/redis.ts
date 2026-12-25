import Redis, { type RedisOptions } from "ioredis";
import { config } from "../../config";

export function redisOptions(): RedisOptions {
  return {
    host: config.redis.host,
    port: config.redis.port,
    ...(config.redis.password ? { password: config.redis.password } : {}),
    ...(config.redis.tls ? { tls: {} } : {}),
    retryStrategy: (times: number) => Math.min(times * 500, 10_000),
  };
}

const connections = new Set<Redis>();
const down = new Set<string>();

export function logRedisError(name: string) {
  return (err: any) => {
    if (down.has(name)) return;
    down.add(name);
    console.log(`⚠️  Redis [${name}] unavailable (${err?.code || err?.message}); retrying in background.`);
  };
}

function markReady(name: string) {
  if (down.delete(name)) console.log(`✅ Redis [${name}] reconnected`);
}

// The only place Redis connections are made. If Redis is down: one warning per outage, keeps retrying, server keeps running.
export function createRedisConnection(name: string, extra: RedisOptions = {}): Redis {
  const client = new Redis({ ...redisOptions(), ...extra });
  client.on("error", logRedisError(name));
  client.on("ready", () => markReady(name));
  client.on("end", () => connections.delete(client));
  connections.add(client);
  return client;
}

let shared: Redis | null = null;

export function getRedis(): Redis {
  if (!shared) shared = createRedisConnection("main");
  return shared;
}

export async function initRedis(timeoutMs = 5_000) {
  const client = getRedis();
  try {
    await Promise.race([
      client.ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), timeoutMs)),
    ]);
    console.log(`✅ Redis connected (${config.redis.host}:${config.redis.port})`);
  } catch {
  }
}

export async function closeRedisConnections() {
  await Promise.all(
    [...connections].map(async (c) => {
      try {
        await c.quit();
      } catch {
        c.disconnect();
      }
    })
  );
  connections.clear();
  shared = null;
}
