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
- Room updates cover stream reconnection, fresh tickets after a stream closes,
  the silence watchdog, polling intervals, background reads, and coalescing
  requests.
- Game audio and turn alerts cover cue playback, stored volume, tab titles, and
  notification permissions.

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

The `signed-in` project makes about 25 calls to `POST /auth/login` per run,
including the explicit logins in `user-settings.spec.ts`. The API allows 30
login attempts per hour for each email (`ACCOUNT_RATE_LIMIT_CONFIG`). Before
the project grows past roughly 26 tests, give long specs their own account or
reuse a session in read-only specs to avoid `429` responses.

Each worker creates a temporary account through `/auth/register`, using an `e2e-<uuid>@example.test` email address. It deletes the account afterward with a parameterized query that requires its exact ID and email address. The `apps/api/test/fixtures/auth-fixture.mjs` helper also generates an expired token to check that Nest rejects it; it reads local configuration without printing secrets. These tests are designed for the local development database.

The scenarios check successful and unsuccessful login, the HttpOnly cookie, persistence after reloading, logout without a full page reload, access after logout, guest redirects, actual JWT expiration, and connection failures. They also cover mobile navigation, language, theme, 404 pages, and profile synchronization across tabs. Each test uses independent cookies and storage.

The room scenarios (`rooms.spec.ts`, `room-realtime.spec.ts`) give every
player a separate browser context. Signed-in players use fresh accounts whose
email verification already opens a session, so they spend no login allowance.
They cover joining with an account or as a guest, copying the invitation,
reloading as a member, invalid, rotated, and full-room invitations, leaving,
host transfer, removal, presence, and idle expiration. They also check that
lobby changes reach other browsers through the event stream at once, that a
lobby catches up after the network drops, and that the presence heartbeat
keeps a player connected while a network blocks the stream. Presence and
expiration use `apps/api/test/fixtures/room-fixture.mjs`, which ages
`last_seen_at` or `last_active_at` only in rooms hosted by temporary E2E
accounts, instead of waiting minutes for the real cutoffs.

The Defend The Attack scenario creates a private room and joins it from an
invitation in a separate browser context. A third guest joins through the API,
which meets the game's minimum player count with two browser contexts. The
test checks the guest alias, room progression, stream CORS, color reservations,
mission notices, opening rolls, and confirmed initial reinforcements. It uses
the existing signed-in fixture to clean up the host account and room.

The turn scenarios (`defend-the-attack-turns.spec.ts`) start a real match and
then replace its state with a prepared turn through `room-fixture.mjs`, so each
test begins where it needs to: an attack within reach, three cards to
exchange, or the conquest that completes a mission. They cover board zoom,
panning, and selection, continent bonuses and undo, combat and the dice reveal
for both players, card exchanges, army movement, victory, and an attack played
from the territory list. Territories are activated with Enter, since islands
put the center of some shapes over the sea. Combat uses real dice, so the
tests check what any roll must satisfy.

`turn-alerts.spec.ts` replaces the Notification API to answer the permission
prompt and record notifications. It covers turning notifications on, a blocked
permission, and a player who returns online after their turn started in a
hidden tab: the notification, the tab title, and the turn on screen.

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

Additional unit tests cover the match transaction and its revision notice,
event tickets and streams, listener reconnection with a mocked PostgreSQL
client, origin normalization, and room membership, moderation, and presence.

Integration tests (`pnpm --filter api test:integration`, `*.integration-spec.ts`
in `test/integration`) boot the whole API against a separate
`ludora_integration` database on the configured PostgreSQL server. The first
run creates it and applies the migrations, and each test empties it first, so
development data stays untouched. They cover what mocks cannot: two players
racing for the last seat, a host starting a match twice or while someone joins,
two players choosing the same color, a host leaving with no successor,
invitation rotation, per-player match views, and room events reaching every API
instance, staying silent on rollback, and resuming after PostgreSQL drops the
connection.

`test/fixtures/auth-fixture.mjs` and `room-fixture.mjs` support the browser
suite. They only touch temporary `e2e-…@example.test` accounts and the rooms
they host in a loopback database, and are never imported by the application.

## Deferred coverage

Known gaps, to be covered when requested.

**Web**

- Room roster rate-limit waits across stream notices, reconnects, and
  visibility changes, including a queued read retried in a hidden tab.
- Sessions in the browser: matching skeletons during loading and renewal,
  session reads during partial prefetching, concurrent cookie writes during
  refresh or password changes, and logout during a refresh.
- Google sign-in in the browser: interrupted completion and serialization with
  a concurrent refresh. A live sign-in remains a deployment check.

**API**

- SSE stream quotas when setup is interrupted before subscription, when the
  sixth subscription is refused, and when setup finishes after shutdown.
- Browsers reconnecting to another API instance after a restart.
- Shared rate limits enforced across several API replicas.
