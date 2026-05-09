# Contributing

Thanks for your interest in contributing! Here's how to get started.

## Development Setup

```bash
git clone https://github.com/rogeliorv/fullstack-starter.git
cd fullstack-starter
pnpm install
pnpm bootstrap
pnpm dev
```

See the [README](README.md) for full documentation.

## Before Submitting a PR

Run the full check suite:

```bash
pnpm -w run format:check
pnpm lint
pnpm -w run check-types
pnpm turbo build
pnpm turbo run test --filter='./apps/*'
```

Or run everything via CI locally by pushing to a branch.

## Commit Conventions

This project uses [Conventional Commits](https://www.conventionalcommits.org/) enforced via [Commitlint](https://commitlint.js.org/). Your commit messages must follow this format:

```
<type>: <short description>

[optional body]
```

**Allowed types:** `feat`, `fix`, `docs`, `chore`, `style`, `refactor`, `ci`, `test`, `perf`, `revert`

**Examples:**

```
feat: add pagination to items endpoint
fix: prevent auth guard from bypassing in production
docs: clarify Docker Compose setup
chore: bump dependencies
```

## Code Style

- **Prettier** formats on every staged commit (via Husky + lint-staged)
- **ESLint** with import sorting catches issues — run `pnpm lint` before pushing
- **TypeScript strict mode** is enabled across all packages — no `any` without justification

## Project Structure

- `apps/web` — Next.js frontend
- `apps/api` — NestJS backend
- `packages/shared` — Zod schemas + types used by both
- `packages/eslint-config` — Shared ESLint rules
- `packages/typescript-config` — Shared TS configs

## Adding a New Feature

1. **Shared types first** — if the feature involves data exchange, add the Zod schema to `packages/shared/src/index.ts`. Export both the schema and the inferred type.
2. **Backend** — add entity, migration, service, controller. Use the `ZodValidationPipe` on inputs.
3. **Frontend** — consume the shared type. If making API calls from the browser, use the typed API client in `apps/web/lib/api.ts`.
4. **Tests** — add at minimum one test for the critical path.

## Reporting Bugs

Open an issue with:

- What you expected to happen
- What actually happened
- Reproduction steps
- Environment (Node version, OS, pnpm version)

## Questions?

Open a discussion or issue on GitHub.
