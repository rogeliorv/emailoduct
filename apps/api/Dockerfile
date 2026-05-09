# Multi-stage build for NestJS API
FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app

# Install all workspace dependencies
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
RUN pnpm install --frozen-lockfile

# Build the API
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY . .
RUN pnpm --filter @repo/api build

# Production runtime — only what the API needs at runtime
FROM base AS runner
ENV NODE_ENV=production

# Install production deps only (no dev tooling like eslint-config, typescript-config)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --prod --frozen-lockfile --ignore-scripts \
  --filter @repo/api --filter @repo/shared

# Copy built API and shared source (shared is type-only, no build step needed)
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared/src ./packages/shared/src

EXPOSE 7778
CMD ["node", "apps/api/dist/main.js"]
