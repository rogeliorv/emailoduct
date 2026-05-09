import { z } from 'zod/v4';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  NEXT_PUBLIC_SHOW_LOGGER: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  API_URL: z.url().optional(),
  NEXT_PUBLIC_SITE_URL: z.url().optional(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().optional(),
  CLERK_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.string().default('/sign-in'),
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: z.string().default('/sign-up'),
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

export const isProd = env.NODE_ENV === 'production';
export const isLocal = env.NODE_ENV === 'development';
export const showLogger = env.NEXT_PUBLIC_SHOW_LOGGER || !isProd;

const isBuilding = process.env.NEXT_PHASE === 'phase-production-build';
if (isProd && !isBuilding) {
  if (!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    throw new Error(
      'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is required in production',
    );
  }
  if (!env.CLERK_SECRET_KEY) {
    throw new Error('CLERK_SECRET_KEY is required in production');
  }
}

export default env;
