# Deployment and operations

[Ludora](https://ludora.cl) runs Next.js on Vercel and the NestJS API with
PostgreSQL on Render. Each app has its own host environment.

## Web on Vercel

- Project root: `apps/web`.
- Set `API_URL` to the Render API's HTTPS origin and `INTERNAL_API_SECRET` to
  the same value as the API. Both are server-only. `SITE_URL` sets the origin
  of `robots.txt` and `sitemap.xml` and falls back to the production domain.
- Deploy API changes before the web versions that depend on them.

## API on Render

The root [`render.yaml`](../render.yaml) Blueprint declares the `ludora-api`
web service: build and start commands, the `/health` check, a build filter
that skips web-only and documentation-only commits, and the variable names.
Secrets use `sync: false`, so their values live only in the Render dashboard.
The `ludora-postgres` database is not part of the Blueprint.

| Setting | Value |
| --- | --- |
| Build | `pnpm install --frozen-lockfile --prod=false && pnpm --filter api exec prisma generate --config prisma7.config.ts && pnpm --filter api build` |
| Start (Free plan) | `pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts && pnpm --filter api start:prod` |

On a paid plan, move `prisma migrate deploy` to the pre-deploy command so it
runs once per deployment. Check the deploy logs to confirm the migrations ran.

### Production variables

- `DATABASE_URL`: the database's **internal** URL. The event listener needs a
  direct connection for `LISTEN`; a transaction-mode pooler would break it.
- `WEB_ORIGIN`: the public web origin, the only one allowed to open the event
  stream. The API refuses to start in production without it.
- `INTERNAL_API_SECRET`: the same value as on Vercel. `JWT_SECRET` and
  `EMAIL_VERIFICATION_SECRET` stay only on Render.
- `PASSWORD_RESET_URL`: the public HTTPS reset page.
- `MAIL_PROVIDER="resend"` with `RESEND_API_KEY` and `MAIL_FROM`.
- `ROOM_IDLE_EXPIRATION_ENABLED`: unset or `"true"`.

### Background work

Mail workers, room expiration, rate-limit cleanup, and session cleanup run
inside the API process, so no extra services are needed. Free instances sleep
when idle; session cleanup also runs at startup. For a manual session cleanup,
build the API and run `pnpm --filter api cleanup:auth-sessions`.

Keep a usable [database backup](../apps/api/docs/postgresql-backup.md).

## Observability

- **Next** logs a JSON `dependency` event for each call to Nest with
  `method`, `route`, `statusCode`, `durationMs`, and a local `errorCode` for
  network or parsing failures.
- **Nest** logs JSON events to standard output:

| Event | What to inspect |
| --- | --- |
| `http.request` | Route, `statusCode`, `outcome`, `durationMs`, and Prisma query count and time. Count `statusCode: 429` per route for rate-limit volume. |
| `dependency` | Google and mail provider calls with `operation`, `outcome`, and `durationMs`. |
| `auth.refresh` | `renewed`, `already_rotated`, `invalid`, `reuse_revoked`, or `error`. |

To follow an uncached call, find its `requestId` in Vercel's logs and search
for the same ID in Render. Next sends it in `x-ludora-request-id`; Nest accepts
it only from trusted callers and returns it in the response. Events omit
query strings, bodies, SQL, credentials, and personal data.

## Release checks

Against the deployed HTTPS setup, check registration email delivery, session
cookies, protected redirects, profile persistence, recovery links pointing to
the web origin, client-IP handling, the event stream, and a live Google
sign-in.
