
import "dotenv/config";
import { z } from "zod";

const booleanFromEnv = z
  .enum(["true", "false"])
  .transform((value) => value === "true");

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  APP_NAME: z
    .string()
    .min(1)
    .default("BEAST-Resident-Rights-and-Resolution-Engine"),

  APP_VERSION: z.string().default("1.0.0"),

  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  HOST: z.string().default("0.0.0.0"),

  API_PREFIX: z.string().default("/api/v1"),

  API_RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(900000),

  API_RATE_LIMIT_MAX_REQUESTS: z.coerce
    .number()
    .int()
    .positive()
    .default(100),

  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://localhost:5432/beast_resident_rights"),

  AUTH_ENABLED: booleanFromEnv.default("true"),

  JWT_ISSUER: z.string().default("beast-system-3"),

  JWT_AUDIENCE: z.string().default("resident-rights-engine"),

  JWT_SECRET: z.string().optional(),

  JWT_EXPIRES_IN: z.string().default("15m"),

  ENCRYPTION_KEY: z.string().optional(),

  AUDIT_LOGGING_ENABLED: booleanFromEnv.default("true"),

  AUDIT_RETENTION_DAYS: z.coerce.number().int().positive().default(2555),

  AUDIT_HASH_CHAIN_ENABLED: booleanFromEnv.default("true"),

  NOTIFICATIONS_ENABLED: booleanFromEnv.default("true"),

  NOTIFICATION_PROVIDER: z
    .enum(["development", "email", "sms"])
    .default("development"),

  NOTIFICATION_RETRY_LIMIT: z.coerce.number().int().min(0).max(10).default(3),

  DOCUMENT_STORAGE_PROVIDER: z
    .enum(["local", "s3"])
    .default("local"),

  DOCUMENT_STORAGE_PATH: z.string().default("./storage/documents"),

  DOCUMENT_MAX_SIZE_MB: z.coerce.number().positive().default(20),

  CONSENT_ENFORCEMENT_ENABLED: booleanFromEnv.default("true"),

  CONSENT_EXPIRATION_CHECK_ENABLED: booleanFromEnv.default("true"),

  BEAST_CORE_API_URL: z.string().url().default("http://localhost:4000/api/v1"),

  BEAST_BENEFITS_API_URL: z
    .string()
    .url()
    .default("http://localhost:4001/api/v1"),

  BEAST_FAMILY_STABILITY_API_URL: z
    .string()
    .url()
    .default("http://localhost:4002/api/v1"),

  LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error"])
    .default("info"),

  HEALTH_CHECK_ENABLED: booleanFromEnv.default("true"),

  METRICS_ENABLED: booleanFromEnv.default("true")
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  const details = parsedEnvironment.error.issues
    .map((issue) => {
      const field = issue.path.join(".");
      return `${field}: ${issue.message}`;
    })
    .join("\n");

  throw new Error(
    `BEAST environment configuration is invalid:\n${details}`
  );
}

const configuration = parsedEnvironment.data;

if (configuration.AUTH_ENABLED) {
  if (!configuration.JWT_SECRET || configuration.JWT_SECRET.length < 32) {
    throw new Error(
      "JWT_SECRET must contain at least 32 characters when authentication is enabled."
    );
  }
}

if (
  !configuration.ENCRYPTION_KEY ||
  configuration.ENCRYPTION_KEY.length < 32
) {
  throw new Error(
    "ENCRYPTION_KEY must contain at least 32 characters."
  );
}

if (
  configuration.NODE_ENV === "production" &&
  configuration.DOCUMENT_STORAGE_PROVIDER === "local"
) {
  throw new Error(
    "Production deployments must use managed document storage."
  );
}

export const env = Object.freeze(configuration);

export type Environment = typeof env;
