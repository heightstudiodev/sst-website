# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Showcase website for SST (Steel Service Trading). npm workspaces monorepo with two apps:

- `apps/web` — Next.js 16 (App Router, React 19, Tailwind CSS 4 via `@tailwindcss/turbopack`), port 3000.
- `apps/api` — NestJS 12 API, port 3001 (`PORT` env var; `src/main.ts` defaults to 3001 so it doesn't clash with Next — `apps/api/AGENTS.md` says 3000, which is outdated).
- `docker-compose.yml` — PostgreSQL 17 (`sst-db`, host port 5433 → container 5432; 5432 is taken by a native Windows PostgreSQL 14 service). Credentials come from `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` in a root `.env` (gitignored; `.env.example` is allowed). The API connects through Prisma 7 (`apps/api/prisma/schema.prisma`, `PrismaService` in `apps/api/src/prisma/`) and reads `DATABASE_URL` from `apps/api/.env` (see `apps/api/.env.example`).

The two apps don't share code; there is no shared package.

## Contexte métier

Site vitrine de SST (Steel Service Trading) : catalogue de produits
par catégorie et demandes de devis, avec un espace admin plus tard.
Détails : @docs/cahier-des-charges.md

## Commands

From the repo root:

```bash
npm install                      # installs all workspaces
npm run dev                      # web + api together (concurrently)
docker compose up -d             # start Postgres
npm run <script> -w apps/web     # run a script in one workspace
npm run <script> -w apps/api
```

`apps/api`: `build`, `start:dev`, `lint` (oxlint, type-aware), `format` (prettier), `test` (Vitest unit, `src/**/*.spec.ts`), `test:e2e` (`test/**/*.e2e-spec.ts`), `test:cov`.
Single test: `npm test -w apps/api -- src/app.controller.spec.ts` or `-- -t "test name"`.

`apps/web`: `dev`, `build`, `lint` (eslint). No test setup yet.

## Framework versions are newer than training data

Both apps ship agent instructions that must be followed — read them before writing code in that app:

- `apps/web/AGENTS.md`: Next.js 16 has breaking changes; consult `apps/web/node_modules/next/dist/docs/` first. `next.config.ts` enables `cacheComponents` and `partialPrefetching`. `next dev` re-adds the agent-rules block to `AGENTS.md` — commit it rather than removing it.
- `apps/api/AGENTS.md` (loaded via `apps/api/CLAUDE.md`): the API is **ESM-only** — relative imports end in `.js`, no `__dirname` (use `import.meta.dirname`), mocks use `vi.fn()`. Prefer first-party `@nestjs/*` packages (config, typeorm/drizzle, throttler, etc.) before adding third-party libraries. NestJS skills live in `apps/api/.claude/skills/`.
- The API uses `@nestjs/observe` (`ObserveModule` in `src/app.module.ts`); it sends no telemetry until `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` are set in `apps/api/.env`.

## Conventions

- Commit messages are in French, Conventional Commits with app scope: `feat(api): ...`, `feat(web): ...`, `chore: ...`.
- Branches: `feat/...`, `chore/...`, merged into `main` via pull requests.

## Règles de travail
- Je suis en apprentissage : explique chaque choix et propose avant de coder.
- Ne modifie que les fichiers nécessaires.
- Jamais de secret dans le code : tout va dans `.env`.
- Workflow Git : une branche par tâche, commits au format `feat:`, `fix:`, `chore:`.
