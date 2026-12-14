# Ludora

Ludora is an online board game platform under development. Players create
accounts or join as guests, gather in private rooms through an invitation link,
and play turn-based games in real time. The first game is Defend The Attack, a
territory conquest game for three to six players.

## Workspace

| Path | Purpose | Documentation |
| --- | --- | --- |
| `apps/web` | Next.js App Router frontend | [Web README](apps/web/README.md) |
| `apps/api` | NestJS API with Prisma and PostgreSQL | [API README](apps/api/README.md) |
| `packages/contracts` | Rules, constants, and types shared by both apps | [Package exports](packages/contracts/package.json) |
| `packages/security` | Internal request rules and session policies | [Security README](packages/security/README.md) |
| `packages/eslint-config` | Shared ESLint rules | [ESLint README](packages/eslint-config/README.md) |
| `docs` | How the main features work | [Documentation](#documentation) |

```text
Browser → Next.js Server Actions / Route Handlers → NestJS → PostgreSQL
   ↑                                                  │
   └──────────── event stream (GET /events) ──────────┘
```

Next keeps the session in `HttpOnly` cookies and calls Nest from its server
with a shared internal secret. Nest owns the business rules and the database.
Browsers only call Nest directly to receive match updates.

## Prerequisites

- Node.js 24.
- pnpm `10.15.1`, as declared in `package.json`.
- Docker with the Compose plugin.

## Local setup

Run every command from the repository root.

1. Install dependencies and create the environment files. Existing files are
   left intact.

   ```bash
   pnpm install --frozen-lockfile
   cp -n .env.example .env
   cp -n apps/api/.env.example apps/api/.env
   cp -n apps/web/.env.example apps/web/.env.local
   ```

   | File | Loaded by | Contents |
   | --- | --- | --- |
   | `.env` | Docker Compose | PostgreSQL name and credentials |
   | `apps/api/.env` | Nest and the Prisma CLI | Database URL, secrets, mail settings |
   | `apps/web/.env.local` | Next.js | API URL and internal secret |

2. Fill in the secrets. Generate each one with:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Use separate values for `JWT_SECRET`, `EMAIL_VERIFICATION_SECRET`, and
   `INTERNAL_API_SECRET` in `apps/api/.env`, and copy only
   `INTERNAL_API_SECRET` into `apps/web/.env.local`. The example
   `DATABASE_URL` already matches the Compose database.

3. Start PostgreSQL and Mailpit, then prepare the database:

   ```bash
   docker compose up -d
   pnpm --filter api exec prisma generate --config prisma7.config.ts
   pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts
   ```

4. Start the API and the web app in two terminals:

   ```bash
   pnpm --filter api start:dev
   pnpm --filter web dev
   ```

| Service | Address |
| --- | --- |
| Web | <http://localhost:3000> |
| API health check | <http://localhost:3001/health> |
| Mailpit inbox | <http://localhost:8025> |
| PostgreSQL | `localhost:5432` |

Register in the web app and read the verification code in Mailpit, which
captures development mail without delivering it.

`docker compose stop` keeps the database. `docker compose down --volumes`
deletes it; check the [migration guide](apps/api/README.md#prisma-and-migrations)
before resetting.

## Checks

```bash
pnpm --filter api lint
pnpm --filter web lint
pnpm --filter api test
pnpm --filter web test
pnpm --filter api test:integration   # needs PostgreSQL running
pnpm --filter web exec tsc --noEmit
```

Browser tests and the API smoke test are described in
[apps/web/TESTING.md](apps/web/TESTING.md).

[CI](.github/workflows/ci.yml) runs on pull requests and pushes to `main`:
lint, types, and unit tests; migrations against an empty database; both builds;
the API smoke test and Playwright; and a dependency audit. Every job except the
audit is required to merge. Dependabot opens weekly grouped updates.

## Documentation

| Topic | Document |
| --- | --- |
| Sessions, sign-in, passwords, email, rate limits | [docs/auth.md](docs/auth.md) |
| Rooms, guests, hosts, presence | [docs/rooms.md](docs/rooms.md) |
| Event stream, polling, sound, turn alerts | [docs/realtime.md](docs/realtime.md) |
| Defend The Attack | [docs/games/defend-the-attack.md](docs/games/defend-the-attack.md) |
| Thousand | [docs/games/thousand.md](docs/games/thousand.md) |
| API routes | [docs/api-endpoints.md](docs/api-endpoints.md) |
| Hosting, production variables, logs | [docs/deployment.md](docs/deployment.md) |
| Data access and transactions | [apps/api/ARCHITECTURE.md](apps/api/ARCHITECTURE.md) |
| Interface design | [apps/web/DESIGN.md](apps/web/DESIGN.md) |
| Tests and deferred coverage | [apps/web/TESTING.md](apps/web/TESTING.md) |
| Coding conventions | [AGENTS.md](AGENTS.md) |
