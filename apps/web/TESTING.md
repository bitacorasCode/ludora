# Ludora tests

Vitest tests live alongside the source code and use `describe` and `it`, Testing Library, and Spanish messages when checking localized UI behavior. Browser tests live in `e2e/`.

## Components, logic, and coverage

From the monorepo root:

```sh
pnpm --filter web test
pnpm --filter web test:coverage
```

The second command generates `apps/web/coverage/index.html` and `coverage-summary.json`.
The report includes source code even when no test imports it. It excludes tests, type declaration files, and index files that only re-export modules. UI components remain included.

Coverage is measured by Vitest. Playwright reports browser flows separately, so a page covered by browser tests may appear with 0% coverage in the Vitest report.

Covered areas:

- Storage: reading, writing, deletion, subscriptions, changes across tabs, and browser errors.
- Profile: schema, corrupt JSON, hydration, editing, avatars, cancellation, asynchronous saving, and persistence failures.
- Preferences: theme and language selection, preserving query parameters and URL fragments.
- Navigation: session-dependent links, active sections, access decisions, and redirects.
- Registration: Server Action validation and the locale used to translate errors.
- Authentication: login and logout actions, pending states, translated errors, cookies, and current-user lookup.
- Password recovery: request and reset actions, confirmation validation, API errors,
  response validation, session removal, invalid links, pending states, duplicate
  submissions, and responses received after navigation or a locale change.
- HTTP client: per-request tokens, reserved headers, network failures, invalid responses, and HTTP/HTTPS policy.
- Shared components: alerts, error states, lists, and accessible textareas.
- Defend The Attack: the derived stage, the viewer's turn key, and the sound
  cues for each situation.

Guard tests invoke the server function and check its redirect decision. Asynchronous route rendering is checked in the browser.

`test/setup.ts` supplies the sizing and pointer-capture APIs missing from jsdom. Playwright checks geometry, actual focus behavior, and persistence after reloading.

## Browser tests

Install Chromium once:

```sh
pnpm --filter web exec playwright install chromium
pnpm --filter web test:e2e
```

You can also use Chrome installed on your computer:

```sh
PLAYWRIGHT_CHANNEL=chrome pnpm --filter web test:e2e
```

These flows require PostgreSQL and the local configuration in `apps/api/.env` (`DATABASE_URL` and `JWT_SECRET`). From the repository root, start PostgreSQL with `docker compose up -d` and apply the API migrations if you have not done so yet.

Playwright uses:

| Service | Port | Purpose |
| --- | --- | --- |
| Nest API | 3101 | Always starts a dedicated process; the development API on 3001 is never reused. |
| Test proxy | 3102 | Forwards requests to Nest and can simulate delays or disconnections. |
| Test Next.js app | 3100 | Uses the separate `.next-e2e/` directory. |

The API only accepts requests signed with the internal secret. Playwright passes a fixed, test-only `INTERNAL_API_SECRET` (`E2E_INTERNAL_API_SECRET` in `e2e/config.ts`) to the Nest and Next servers it starts, overriding the local `.env` files for those processes. Fixtures and specs that call Nest directly sign their requests with the same value through the overridden `request` fixture; browser pages never receive it.

The `signed-in` and `guest` projects share this Next server. Sessions use cookies containing JWTs issued by the real API; there are no authentication aliases or access booleans.

The `signed-in` project logs its worker account in through `POST /auth/login` once per test, plus the explicit logins in `user-settings.spec.ts`: about 24 logins per run. The API allows 30 login attempts per hour for each email (`ACCOUNT_RATE_LIMIT_CONFIG`). Before the signed-in suite grows past roughly 26 tests, give long specs their own account or reuse one session in read-only specs; otherwise later tests will receive `429`.

Each worker creates a temporary account through `/auth/register`, using an `e2e-<uuid>@example.test` email address. It deletes the account afterward with a parameterized query that requires its exact ID and email address. The `apps/api/test/fixtures/auth-fixture.mjs` helper also generates an expired token to check that Nest rejects it; it reads local configuration without printing secrets. These tests are designed for the local development database.

The scenarios check successful and unsuccessful login, the HttpOnly cookie, persistence after reloading, logout without a full page reload, access after logout, guest redirects, actual JWT expiration, and connection failures. They also cover mobile navigation, language, theme, 404 pages, and profile synchronization across tabs. Each test uses independent cookies and storage.

Disconnections are simulated only in the test proxy: the developer's API is neither stopped nor modified. The proxy returns to normal mode after each test.

The server runs `next dev`. Next's `instant` checks may show development warnings when executing redirects or `notFound()`. For final release validation, repeat the flows against a production build.

### Password recovery with Mailpit

Run the complete recovery scenarios with:

```sh
pnpm --filter web test:e2e e2e/password-recovery.spec.ts --project=guest
```

These tests create separate verified accounts for each recovery scenario so
changing a password cannot affect the shared authentication account. They check
the real recovery email, password change notification, login with the new
password, rejection of the old password and JWT, token reuse, and two concurrent
submissions of one link.

The expiration scenario changes only `expires_at` on the reset row belonging to
its temporary account. The fixture requires a local development database and
matches both the account UUID and its `e2e-<uuid>@example.test` email. It does not
change application limits, the server clock, or other users' records. Test
cleanup removes only the temporary accounts and their captured messages.

Recovery traces and screenshots are disabled because they can contain passwords
or tokens. The email links are checked for a local origin and opened on the test
web server, preserving their path and query. The tests also check missing,
malformed, and repeated token parameters and the page's referrer metadata.

Mocked transactions in the API unit tests check coordination; the concurrent
browser scenario checks single consumption against PostgreSQL itself.

### Focused runs and reports

```sh
pnpm --filter web test:e2e e2e/email-verification.spec.ts --project=guest
pnpm --filter web test:e2e e2e/profile.spec.ts --project=signed-in
```

The signed-in fixture reuses a verified temporary account and creates a fresh
session per test, so a rotation or revocation cannot affect a later test.
Sensitive authentication, verification, and recovery suites disable traces and
screenshots. Treat other browser artifacts as possibly containing account data
and keep them out of Git.

Failures generate screenshots and traces in `test-results/`. The HTML report is saved in `playwright-report/`:

```sh
pnpm --filter web exec playwright show-report
```

## API tests

```sh
pnpm --filter api test
pnpm --filter api test:e2e
```

Unit tests live next to the code as `*.spec.ts` and mock persistence and
external services, so they need no database or SMTP. They cover authentication,
sessions, recovery, mail workers, guards, environment validation, and every
Defend The Attack rule: colors and missions, the opening roll, reinforcements
and continent bonuses, combat, cards and exchanges, turns and movement, and
victory. Rule tests replace dice and shuffles with fixed values and build
matches with `test/fixtures/defend-the-attack.ts`.

The smoke suite (`test:e2e`) boots the whole app against the configured
database. It checks `/health`, request IDs, that only `/health` and
`/events` accept calls without the internal secret, that the event stream
refuses missing or invalid tickets, and that JWT routes require a session.

`test/fixtures/auth-fixture.mjs` supports the browser suite. It only touches
temporary `e2e-…@example.test` accounts in a loopback database and is never
imported by the application.

## Deferred coverage

Known gaps, to be covered when requested.

**Web**

- Sessions: matching skeletons during loading and renewal, session reads
  during partial prefetching, early renewal on activity, concurrent cookie
  writes during refresh or password changes, logout during refresh or without
  a refresh cookie, and failed renewals that keep the cookies.
- Registration: shared normalization, and queued or uncertain verification
  responses.
- Google sign-in: the staged callback, matching ID and state, cookie
  consumption, interrupted completion, retry after expiry, and serialization
  with a concurrent refresh. A live sign-in remains a deployment check.
- Account: the change-password and profile-save request payloads, and their
  rejection after an account switch.
- Rooms in the browser: creation, invitations, joining with an account or as a
  guest, the full-room notice, invalid links, reloading as a member, roster
  updates across browsers, leaving, ownership transfer, removal, invitation
  rotation, guest aliases, presence and expiration, and following the game
  selection and match start.
- Defend The Attack in the browser: board zoom, panning, and selection, the
  mission notice, the opening, reinforcement drafts, combat and the result
  reveal, cards and exchanges, movement, victory, and screen-reader coverage of
  the territory view.
- Real-time client: stream reconnection, the silence watchdog, the polling
  fallback, sound cue playback, and turn alerts.

**API**

- Rooms: creation authorization, private reads, duplicate joins, guest access,
  concurrent requests for the last seat, leaving, host transfers, bans,
  invitation rotation, guest aliases, presence, expiration, game selection,
  match start with player limits and concurrent joins, concurrent color
  selection, and mission visibility per viewer.
- Match flow: `MatchStateService.applyMove` locking, finished-match rejection,
  and finish recording, and the Defend The Attack service wiring.
- Event pipeline: `pg_notify`, listener reconnection, ticket issuing and
  verification, stream filtering, membership checks, and CORS.
- Observability: timing fields, `429` records, refresh outcome logs, and shared
  rate limits across replicas.
