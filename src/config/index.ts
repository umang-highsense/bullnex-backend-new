import dotenv from "dotenv";
import { z } from "zod";
import moment from "moment-timezone";

dotenv.config();

// Every setting comes from .env only; the server refuses to start if a value is missing or invalid.
const EnvSchema = z.object({
  HOST: z.string().min(1).default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(3002),
  TIMEZONE: z.string().min(1).default("Asia/Kolkata").refine((tz) => !!moment.tz.zone(tz), "must be a valid IANA timezone, e.g. Asia/Kolkata"),
  APP_URL: z.string().min(1).default("http://localhost:3002"),

  DATABASE_HOST: z.string().min(1),
  DATABASE_PORT: z.coerce.number().int().positive().default(5432),
  DATABASE_USER: z.string().min(1),
  DATABASE_PASSWORD: z.string(),
  DATABASE_NAME: z.string().min(1),
  DATABASE_SSL: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),

  REDIS_HOST: z.string().min(1).default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_TLS: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  QUEUE_PREFIX: z.string().min(1).default("bullnex"),

  JWT_SECRET: z.string().min(1),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(20).default(10),

  FILE_ACCESS_URL: z.string().min(1),

  // Self health-ping: our public URL (Render sets RENDER_EXTERNAL_URL itself). Empty = no ping (e.g. local).
  HEALTH_PING_URL: z.string().optional(),
  RENDER_EXTERNAL_URL: z.string().optional(),
  HEALTH_PING_INTERVAL_SECONDS: z.coerce.number().int().min(10).default(60),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.errors.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid .env configuration:\n${issues}`);
}

const env = parsed.data;

// Whole Node process runs in IST, whatever timezone the server machine uses.
process.env.TZ = env.TIMEZONE;

export const config = Object.freeze({
  app: {
    name: "bullnex-backend",
    host: env.HOST,
    port: env.PORT,
    timezone: env.TIMEZONE,
    url: env.APP_URL,
  },

  database: {
    host: env.DATABASE_HOST,
    port: env.DATABASE_PORT,
    user: env.DATABASE_USER,
    password: env.DATABASE_PASSWORD,
    name: env.DATABASE_NAME,
    ssl: env.DATABASE_SSL,
  },

  redis: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    tls: env.REDIS_TLS,
  },

  queue: {
    prefix: env.QUEUE_PREFIX,
  },

  security: {
    jwtSecret: env.JWT_SECRET,
    bcryptSaltRounds: env.BCRYPT_ROUNDS,
  },

  healthPing: {
    url: env.HEALTH_PING_URL || env.RENDER_EXTERNAL_URL || "",
    intervalSeconds: env.HEALTH_PING_INTERVAL_SECONDS,
  },

  file: {
    access_url: env.FILE_ACCESS_URL,
  },
});

export type AppConfig = typeof config;
