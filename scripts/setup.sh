#!/bin/bash
set -e

echo "Setting up Fullstack Starter..."

# Copy env files if they don't exist
if [ ! -f apps/web/.env.local ]; then
  cp apps/web/.env.example apps/web/.env.local
  echo "Created apps/web/.env.local"
fi

if [ ! -f apps/api/.env ]; then
  cp apps/api/.env.example apps/api/.env
  echo "Created apps/api/.env"
fi

# Seed database if it doesn't exist
if [ ! -f apps/api/dev.db ]; then
  echo "Seeding database..."
  pnpm seed
  echo "Database seeded"
fi

echo "Setup complete! Run 'pnpm dev' to start."
