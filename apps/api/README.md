# Ludora API

The NestJS backend: authentication, profiles, rooms, games, and the event
stream, persisted in PostgreSQL. Next calls it from its server; browsers only
connect directly to receive match updates.

Set up the workspace with the [root README](../../README.md) first.

## Stack and structure

- NestJS with Express, TypeScript, and NodeNext ESM imports.
- Prisma ORM 7 with the PostgreSQL driver adapter.
- Zod DTOs validated by a global pipe.
- Argon2id password hashing and JWT access tokens.
- Nodemailer for local SMTP and Resend over HTTPS for real delivery.
- Vitest for unit tests and Supertest for the smoke test.

```text
apps/api/
├── prisma/             # Schema and committed migrations
├── prisma7.config.ts   # Prisma CLI configuration
├── src/
│   ├── auth/           # Sessions, verification, recovery, Google sign-in
│   ├── common/         # Guards, decorators, exceptions, filters, client IP
│   ├── config/         # Environment validation and rate limits
│   ├── events/         # Event tickets and the SSE stream
│   ├── games/          # One folder per game, plus shared match services
│   ├── generated/      # Generated Prisma client; do not edit
│   ├── mail/           # SMTP and Resend transports
│   ├── profile/        # Profile reads and writes
│   ├── rooms/          # Rooms, membership, presence, and matches
│   └── users/          # Users and persistence
└── test/               # Smoke test and test fixtures
```

Controllers validate and delegate, services coordinate use cases, and
repositories own Prisma queries. Modules use each other's public services, not
their repositories. [ARCHITECTURE.md](ARCHITECTURE.md) covers transactions and
data-access invariants.

## Environment

`apps/api/.env`, based on [`.env.example`](.env.example). Nest and the Prisma
CLI load it; the root `.env` belongs to Docker Compose.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` locally, `production` when deployed. |
| `PORT` | HTTP port, `3001` by default. |
| `DATABASE_URL` | PostgreSQL connection URL. |
| `JWT_SECRET` | 64 hexadecimal characters; signs access tokens and event tickets. |
| `INTERNAL_API_SECRET` | 64 hexadecimal characters, shared with the web server. |
| `EMAIL_VERIFICATION_SECRET` | 64 hexadecimal characters for verification codes. |
| `PASSWORD_RESET_URL` | Web reset page; HTTPS outside loopback hosts. |
| `WEB_ORIGIN` | Web origin allowed to open `GET /events`. Required in production; `http://localhost:3000` elsewhere. |
| `ROOM_IDLE_EXPIRATION_ENABLED` | `"true"` or `"false"`; off by default in development. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google sign-in. |
| `MAIL_PROVIDER` | `smtp` for Mailpit or `resend` for real delivery. |
| `MAIL_FROM` | Sender identity. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Local Mailpit settings. |
| `RESEND_API_KEY` | Sending key when `MAIL_PROVIDER=resend`. |

The API validates its configuration at startup and refuses to run with missing
or malformed values. Restart it after changing the file.

## Run locally

```bash
pnpm --filter api start:dev
curl http://localhost:3001/health
```

For a compiled run: `pnpm --filter api build` and then
`pnpm --filter api start:prod`.

## Prisma and migrations

Every Prisma command needs `--config prisma7.config.ts`.

```bash
# Create a migration after changing the schema
pnpm --filter api exec prisma migrate dev --config prisma7.config.ts --name describe_the_change
pnpm --filter api exec prisma generate --config prisma7.config.ts

# Apply committed migrations, also during deployment
pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts

# Inspect
pnpm --filter api exec prisma migrate status --config prisma7.config.ts
pnpm --filter api exec prisma studio --config prisma7.config.ts
```

Commit schema changes with their migrations and never edit an applied
migration. If Prisma reports a modified migration or asks for a reset, find the
cause before accepting data loss.

## Tests

```bash
pnpm --filter api test
pnpm --filter api test src/games/defend-the-attack/rules/combat.spec.ts
pnpm --filter api test:e2e
pnpm --filter api test:integration
```

Unit tests mock persistence and external services, so they need no database.
The smoke test (`test:e2e`) boots the whole app against the configured
database. Integration tests (`test:integration`) run against their own
`ludora_integration` database on the same PostgreSQL server, which they create
and migrate on the first run. More in [apps/web/TESTING.md](../web/TESTING.md).

## How features work

- [API endpoints](../../docs/api-endpoints.md)
- [Authentication, email, and rate limits](../../docs/auth.md)
- [Rooms](../../docs/rooms.md)
- [Event stream](../../docs/realtime.md)
- [Defend The Attack](../../docs/games/defend-the-attack.md)
- [Deployment on Render and observability](../../docs/deployment.md)
