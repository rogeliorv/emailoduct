import { z } from 'zod/v4';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(7778),
  CORS_ORIGIN: z.string().default('http://localhost:7777'),
  DATABASE_URL: z.string().default('dev.db'),
  CLERK_SECRET_KEY: z.string().optional(),

  // Emailoduct config
  ANTHROPIC_API_KEY: z.string().optional(),
  CLAUDE_MODEL: z.string().default('claude-sonnet-4-5'),
  INBOUND_DOMAIN: z.string().default('in.emailoduct.local'),
  INBOUND_SHARED_SECRET: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment variables:',
    z.prettifyError(parsed.error),
  );
  throw new Error('Invalid environment variables');
}

const env = parsed.data;

if (env.NODE_ENV === 'production' && !env.CLERK_SECRET_KEY) {
  throw new Error('CLERK_SECRET_KEY is required in production');
}

export default env;
