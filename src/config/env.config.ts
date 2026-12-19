
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  PORT: z.coerce.number().int().positive().default(3000),

  API_PREFIX: z.string().startsWith('/').default('/api/v1'),

  DATABASE_URL: z.string().url(),

  MONGODB_URI: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32),

  JWT_REFRESH_SECRET: z.string().min(32),

  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),

  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  SYNC_WORKER_INTERVAL_MS: z.coerce.number().int().positive().default(5000),

  SYNC_BATCH_SIZE: z.coerce.number().int().positive().default(50),

  SYNC_MAX_RETRIES: z.coerce.number().int().positive().default(5),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment configuration:');
  console.error(parsedEnv.error.flatten().fieldErrors);

  process.exit(1);
}

export const env = Object.freeze(parsedEnv.data);
