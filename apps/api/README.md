# Ludora API

NestJS backend for Ludora. It owns authentication, email verification, password
recovery, and profile persistence in PostgreSQL. Next calls this API from its
server; Nest authorizes protected operations.

Start with the [monorepo setup](../../README.md) to install dependencies, configure
environment files, and start PostgreSQL and Mailpit. See
[ARCHITECTURE.md](./ARCHITECTURE.md) for repository responsibilities, transactions,
and authentication invariants, and the [web README](../web/README.md) for browser
flows and Playwright tests.

All commands below run from the repository root.

## Stack and structure

- NestJS with Express, TypeScript, and NodeNext ESM imports.
- Prisma ORM 7 with the PostgreSQL driver adapter and a generated TypeScript client.
- Zod DTOs validated through Nest's global `StandardSchemaValidationPipe`.
- Argon2id password hashing and JWT access tokens.
- Nodemailer for local SMTP email and Resend over HTTPS for real delivery.
- Vitest for unit tests and Supertest for the API smoke test.

```text
apps/api/
├── prisma/             # Schema and committed migrations
├── prisma7.config.ts   # Explicit Prisma CLI configuration
├── src/
│   ├── auth/           # Authentication, verification, and recovery
│   ├── common/         # Guards, exceptions, filters, and IP handling
│   ├── config/         # Rate-limit and deployment-specific IP rules
│   ├── generated/      # Generated Prisma client; do not edit manually
│   ├── mail/           # SMTP and Resend transports
│   ├── prisma/         # Client and connection lifecycle
│   ├── profile/        # Authenticated profile reads and writes
│   └── users/          # User services and persistence
└── test/               # API smoke test and local browser-test support
```

Controllers validate and delegate; services coordinate use cases; repositories
own Prisma queries. `PrismaService` manages the client and connection pool.
Repositories are internal to their modules. Other modules use public services
rather than importing one another's repositories.

## Environment

Use [`.env.example`](./.env.example) as the template for `apps/api/.env`. Nest loads
this file when launched through workspace commands. Prisma's explicit config also
loads this app's environment file. The root `.env` belongs to Docker Compose and
is not automatically the API configuration.

| Variable                    | Purpose                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                  | `development` locally; `production` for a production deployment.                                                |
| `GOOGLE_CLIENT_ID`          | Google OAuth web application's client identifier.                                                              |
| `GOOGLE_CLIENT_SECRET`      | Server-only Google OAuth client secret.                                                                        |
| `GOOGLE_REDIRECT_URI`       | Exact registered callback URL in Next, such as `http://localhost:3000/api/auth/google/callback`.                  |
| `PORT`                      | HTTP port; defaults to `3001`.                                                                                  |
| `DATABASE_URL`              | PostgreSQL connection string matching the local Compose database or deployed database.                          |
| `JWT_SECRET`                | Exactly 64 hexadecimal characters. Signs and verifies access tokens; validated at startup.                      |
| `INTERNAL_API_SECRET`       | Exactly 64 hexadecimal characters, matching the web server's value. Authenticates forwarded client-IP metadata. |
| `EMAIL_VERIFICATION_SECRET` | Independent 64-character hexadecimal secret used to derive and hash verification codes.                         |
| `PASSWORD_RESET_URL`        | Trusted web reset-page URL without a query or fragment. Locally: `http://localhost:3000/reset-password`.        |
| `WEB_ORIGIN`                | Origin of the web app, the only one allowed to open `GET /events` from a browser. Required in production; defaults to `http://localhost:3000` elsewhere. |
| `MAIL_PROVIDER`             | Required provider selector: `smtp` for Mailpit or `resend` for real delivery. Independent of `NODE_ENV`.          |
| `SMTP_HOST`                 | SMTP host; local Mailpit uses `127.0.0.1`.                                                                      |
| `SMTP_PORT`                 | SMTP port; local Mailpit uses `1025`.                                                                           |
| `SMTP_SECURE`               | Literal `true` or `false`; local Mailpit uses `false`.                                                          |
| `MAIL_FROM`                 | Sender identity used by email templates.                                                                        |
| `RESEND_API_KEY`            | Server-only sending key required when `MAIL_PROVIDER=resend`; restrict it to the verified sending domain.        |

Generate and store secrets using the root setup instructions. Keep the JWT and
verification secrets independent from the shared internal-request secret. Never
commit environment files containing credentials.

Production password-reset links require HTTPS. HTTP is accepted only for loopback
hosts in development and tests. The reset URL comes from trusted configuration,
not a value supplied by the user.

## Run locally

With the database migrated and the Prisma client generated:

```bash
pnpm --filter api start:dev
```

The API normally listens at `http://localhost:3001`. Check database connectivity:

```bash
curl http://localhost:3001/health
```

The health response includes `status` and `database`. The API runs `SELECT 1` so
the check depends only on PostgreSQL connectivity. The outcome is reused for 5
seconds so repeated checks cannot exhaust the database connection pool.

For a compiled run:

```bash
pnpm --filter api build
pnpm --filter api start:prod
```

## Prisma and migrations

This project uses `prisma7.config.ts`; include `--config` in Prisma commands.
The generated client lives in `src/generated/prisma`.

Generate the client after installing dependencies or changing the schema:

```bash
pnpm --filter api exec prisma generate --config prisma7.config.ts
```

Create and apply a schema migration against the local development database:

```bash
pnpm --filter api exec prisma migrate dev --config prisma7.config.ts --name describe_the_change
pnpm --filter api exec prisma generate --config prisma7.config.ts
```

Apply committed migrations to a prepared database, including during deployment:

```bash
pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts
```

Inspect migration status or browse local data:

```bash
pnpm --filter api exec prisma migrate status --config prisma7.config.ts
pnpm --filter api exec prisma studio --config prisma7.config.ts
```

Commit schema changes together with their migration directories. Keep previously
applied migrations unchanged: their history reproduces the database. If Prisma
reports a modified migration or requests a reset, inspect the cause before
accepting data loss. A reset is not a routine setup or deployment step.

## HTTP endpoints

There is no global URL prefix. Bodies are JSON. Protected routes require
`Authorization: Bearer <access-token>`.

| Method | Path                        | Behavior                                                                                                                |
| ------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/health`                   | Checks PostgreSQL connectivity.                                                                                        |
| `POST` | `/auth/register`            | Accepts `nickname`, `email`, and `password`; creates an unverified account and returns verification metadata (`201`).   |
| `POST` | `/auth/verify-email`        | Accepts `verificationId` and `code`; confirms the email and returns an access token and user (`200`).                   |
| `POST` | `/auth/resend-verification` | Accepts `verificationId`; renews the code when allowed and returns delivery and retry information (`200`).              |
| `POST` | `/auth/login`               | Accepts `email` and `password`; returns an authenticated session or the pending-verification next step (`200`).         |
| `POST` | `/auth/refresh`             | Internal requests only. Accepts `refreshToken` and returns rotated credentials and session deadlines (`200`).          |
| `POST` | `/auth/activity`            | Internal request with a verified JWT. Records activity for the current session when eligible (`200`).                  |
| `POST` | `/auth/logout`              | Internal requests only. Accepts `refreshToken` and revokes its session (`200`).                                            |
| `POST` | `/auth/logout/current`      | Internal request with a valid access JWT. Revokes the session identified by the JWT (`200`).                             |
| `POST` | `/auth/google/start`        | Internal requests only; returns the Google authorization URL and expiring signed flow context (`200`).                |
| `POST` | `/auth/google/callback`     | Internal requests only; accepts `flowToken` and `responseParameters`; resolves sign-in or pending registration (`200`). |
| `POST` | `/auth/oauth/registration-context` | Internal requests only; validates `registrationToken` and returns its email context and expiration (`200`). |
| `POST` | `/auth/oauth/register`      | Internal requests only; accepts `registrationToken`, `nickname`, and optional `email`; creates the account and returns a session or verification metadata (`201`). |
| `POST` | `/auth/forgot-password`     | Accepts `email`; acknowledges a valid request without revealing account existence or delivery status (`202`).           |
| `POST` | `/auth/reset-password`      | Accepts `token` and `password`; consumes the recovery link and updates the password (`200`).                            |
| `POST` | `/auth/change-password`     | Requires a verified JWT and a body with `currentPassword`, `password`, and `expectedUserId`. Returns replacement credentials and the user (`200`). |
| `GET`  | `/auth/me`                  | Returns the authenticated user, nullable `avatarPresetId`, and boolean `hasPassword`; never returns a password hash.      |
| `GET`  | `/profile`                  | Returns the authenticated user's avatar preset and biography.                                                           |
| `PUT`  | `/profile`                  | Saves `avatarPresetId` and `bio` for the authenticated user. Requires `expectedUserId` to match the JWT user ID.            |
| `POST` | `/rooms`                    | Creates a private room for the authenticated host and returns `id`, `capacity`, and `inviteCode` (`201`).                 |
| `GET`  | `/rooms/:roomId`            | Returns the roster, capacity, and nullable `selectedGameId`, `activeMatchId`, and `match` to an authenticated member (`200`). Only the host of an open lobby receives the invitation code. |
| `POST` | `/rooms/join`               | Lets an authenticated user join with an `inviteCode` and returns the room ID (`200`).                                  |
| `POST` | `/rooms/join/guest`         | Internal. Accepts `inviteCode` and `guestCredential` and returns the room ID (`200`).                                     |
| `POST` | `/rooms/:roomId/guest-access` | Internal. Returns the roster, capacity, and nullable `selectedGameId`, `activeMatchId`, and `match` to a guest with the corresponding `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/leave`       | Removes the authenticated membership identified by `memberId` and returns `{ accepted: true }` (`200`).             |
| `POST` | `/rooms/:roomId/leave/guest` | Internal. Removes the guest membership using `memberId` and `guestCredential` (`200`).                             |
| `POST` | `/rooms/:roomId/presence`    | Records a heartbeat for the authenticated `memberId` and returns `{ accepted: true }` (`200`).                       |
| `POST` | `/rooms/:roomId/presence/guest` | Internal. Records a heartbeat for `memberId` using its `guestCredential` (`200`).                                  |
| `POST` | `/rooms/:roomId/events/ticket` | Issues a one-hour ticket for the authenticated `memberId` to open the event stream. Returns `{ ticket, expiresAt }` (`200`). |
| `POST` | `/rooms/:roomId/events/ticket/guest` | Internal. Issues the same ticket using the guest's `guestCredential` (`200`). |
| `GET`  | `/events?ticket=` | Browser-facing event stream (`text/event-stream`) for the ticket's room. See [Match events](#match-events). |
| `POST` | `/rooms/:roomId/host`        | The current host can transfer ownership using `memberId` and a registered `targetMemberId` in the same room (`200`). |
| `POST` | `/rooms/:roomId/kick`        | The current host can remove and block a member using `memberId` and `targetMemberId` (`200`).                          |
| `POST` | `/rooms/:roomId/invite/rotate` | The current host can replace the invitation link using `memberId` and the current `inviteCode` (`200`).                    |
| `POST` | `/rooms/:roomId/game`        | The current host selects a compatible game using `memberId` and `gameId`. Returns `{ accepted: true }` (`200`). |
| `POST` | `/rooms/:roomId/match/start` | Starts the selected game for the current host using `memberId`. Rechecks connected player limits and returns `{ matchId }` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/color` | Reserves an available `color` for the authenticated `memberId` in the specified `matchId`. Returns the viewer's match state (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/color/guest` | Internal. Reserves a color using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/roll` | Records an opening die roll for the authenticated `memberId` in the specified `matchId` and `round`. Returns the viewer's match state (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/roll/guest` | Internal. Records an opening die roll using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/placement` | Confirms initial or start-of-turn reinforcements using `memberId`, `matchId`, `expectedRevision`, and `placements`. Returns the updated match state (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/placement/guest` | Internal. Confirms reinforcements using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/attack` | Resolves an attack from `fromTerritoryId` to `toTerritoryId` for `memberId` at the submitted `expectedRevision`. Returns the updated match state (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/attack/guest` | Internal. Resolves the same attack using the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/turn/movement` | Starts the authenticated member's movement phase at the submitted `expectedRevision` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/turn/movement/guest` | Internal. Starts movement using the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/turn/end` | Applies the ordered `moves` and ends the authenticated member's turn at the submitted `expectedRevision`. Returns the updated match state (`200`). |
| `POST` | `/rooms/:roomId/match/defend-the-attack/turn/end/guest` | Internal. Ends the turn using the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/first-player` | Draws a card for the authenticated `memberId` to decide who plays first, using `matchId` and `round`. Returns the viewer's table (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/first-player/guest` | Internal. Draws for the first turn using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/draw` | Takes the top card of the stock or the whole discard pile, chosen with `source`, at the submitted `expectedRevision`. Returns the viewer's table (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/draw/guest` | Internal. Draws using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/discard` | Discards `cardId` from the authenticated member's hand and passes the turn, at the submitted `expectedRevision` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/discard/guest` | Internal. Discards using the same fields and the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/initial` | Lays down the first three trios, sent as `groups` of card IDs, at the submitted `expectedRevision` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/initial/guest` | Internal. Lays down the first trios using the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/group` | Lays down a new group from `cardIds` after the player's first lay-down (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/group/guest` | Internal. Lays down a group using the guest's `guestCredential` (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/add` | Adds `cardIds` to the table group `meldId`, owned by any player (`200`). |
| `POST` | `/rooms/:roomId/match/thousand/meld/add/guest` | Internal. Adds cards using the guest's `guestCredential` (`200`). |

DTOs reject unexpected fields. Password confirmation belongs to the web form and
must not be sent in registration or password-reset bodies. Shared validation,
game, profile, and room contracts live in `packages/contracts`.

Room creation uses the database capacity default and reserves the host's
membership in the same nested Prisma write. Joining locks the room while
checking existing membership and capacity. Existing members can rejoin a full
room. The API stores a room-specific hash of each guest credential.

Guests receive the first available positive alias number in their room. The
join transaction assigns it, and a unique index enforces the allocation.
Existing guest memberships were assigned numbers in join order. Registration
reserves the localized guest alias format.

Leaving and transferring ownership lock the same room row as joining. When
the host leaves, the earliest-joined connected registered member becomes
host. If no eligible member remains, the room closes and its invitation is
invalidated. Former members can still read why the room closed during the
seven-day retention window.

Heartbeats update the member and room timestamps under the room lock. A
member is connected if its last signal is less than two minutes old. While
the room has connected members, a heartbeat releases seats that have been
inactive for five minutes and applies the same host succession rule. If the
whole room disconnects, idle expiration closes the room 30 minutes after the
last activity. Nest closes expired rooms once a minute. Reads and joins apply
the deadline even between sweeps. Cleanup removes rooms after the retention
window.

Idle expiration is disabled by default when `NODE_ENV="development"` and
enabled otherwise. Set `ROOM_IDLE_EXPIRATION_ENABLED="true"` locally to
exercise expiration. Before deploying on Render, confirm the 30-minute policy
is enabled and the variable is set to `"true"` or left unset.

Removing a member stores a room-scoped ban for the account or guest credential
and frees the seat in the same transaction. Joining checks this ban even after
the host regenerates the invitation. A ban is removed when its room is deleted.

Game selection locks the room while it checks host membership and counts
connected players, including guests. Each game's player limits come from
`@ludora/contracts/games`. The selection stays on the room if players disconnect.

Starting a match assigns one active match ID while holding the same room lock.
New members and lobby changes are blocked while that ID is set. Current
members can reconnect, and heartbeats preserve their seats while the match is
active. The idle expiration policy also applies to rooms with an active match.
The finish time is recorded under the same lock as the winning move, and
moves sent after it receive `410 Gone`.

`GET /rooms/active/memberships` lists an authenticated member's active rooms
and matches. `POST /rooms/active/memberships/guest` checks up to twelve room
references against the guest credential. Room reads accept an optional
`matchId` query parameter. Authorized viewers receive `410 Gone` with a
specific error code for a closed room. Finished matches stay readable so
players can review the result.

### Match events

Every accepted move runs `pg_notify('match_updates', { roomId, matchId, revision })`
inside its transaction, so PostgreSQL delivers the notice only when the move
commits. `MatchEventsListener` holds one dedicated `pg` connection with `LISTEN`
and reconnects with backoff; notices sent while it is disconnected are lost, and
clients catch up from the match revision.

The browser opens `GET /events?ticket=…` directly on the API. Next issues the
ticket through the internal ticket routes after the API checks the membership.
The ticket is a JWT with its own audience (`ludora-events`), carries only
`roomId` and `memberId`, and lasts one hour so `EventSource` can reconnect with
the same URL. The stream:

- rechecks the membership on connection and on a `ping` every 25 seconds, and
  closes once the member leaves or is removed;
- sends `match.updated` events with `{ matchId, revision }` and the revision as
  the event ID, never match state; each player then reads their own view;
- allows five open streams per member and is rate limited per client IP.
- closes every open stream when the API shuts down, so the HTTP server can stop
  and clients reconnect to the next instance.

Automated coverage of the notification, the listener's reconnection, ticket
issuance and verification, and the stream's filtering, membership checks, and
CORS is deferred until requested.

Each game's moves live under `/rooms/:roomId/match/<gameId>`, so games never
share a route. Each `room_matches` row records its `game_id`, and its `state`
column holds the complete state of that game, including hidden hands and
missions. Room reads return a nullable `match` object whose
`gameId` tells clients how to read its `state`.

Defend The Attack records its `phase` in the match state: `colors`,
`opening-roll`, `initial-placement`, `turns`, and `finished`. The current
`turn` names the player and their step (`reinforcements`, `attack`, or
`movement`); initial placement uses the same `turn` with the reinforcements
step. It seats connected
members in join order and includes the host who starts it. Each player reserves
one available color under the room lock. When the final color is chosen, the
same transaction deals one secret mission per seat from a shuffled deck and
opens rolling. Elimination cards keep the assigned target. The active objective
is to conquer 24 territories when the holder draws their own color or another
player defeats the target. Room reads and move responses return only the
viewer's own mission in `match.state.mission`. Each eligible member can roll once per round. Ties for the highest
roll advance only the tied players to the next round. Once a winner is known,
the API shuffles all 42 territories,
deals them in turn order with any extras going to the last players, and places
one army in each territory. Initial placement begins with the winner and
continues in seat order. Each player places half their territories in
reinforcements, rounded down, with a minimum of three. Within one transaction
the API checks the turn, ownership, and exact reinforcement total, adds the
armies, and advances to the next player. Room reads include this state in
`match.state`.

The final placement opens combat with the opening winner. The API verifies
the turn, board revision, ownership, and land or sea adjacency while holding
the room lock. It rolls up to three dice per side, pairs them highest first,
and gives ties to the defender. A conquest transfers one army and the latest
attack result is saved with the board. The current turn also records whether
the player has conquered any territory. Starting movement ends the attack
phase for the current turn. The server applies movement when the turn ends.
Each move requires a continuous land or sea route through territories owned by
the player and leaves at least one army at the origin. Movement and turn
advancement commit together.
Ending the turn advances in seat order and skips players without territory.
Starting with the second combat round, each turn requires reinforcements
before attacking. The API applies the same base formula and adds a bonus for
each continent the player fully owns at the start of their turn. It validates
the exact total, the current match revision, and that each bonus is placed
within its continent. Confirming placement opens the attack phase for the same
player.

Each match shuffles a fixed deck of 42 territory cards and two wild cards at
creation. Ending a turn with at least one conquest moves the top card into that
player's hand in the same transaction. When the pile is empty, the turn still
ends normally. An attack that conquers a player's last territory moves all of
that player's cards into the attacker's hand in the same transaction; the
attacker can exchange them from their next reinforcements, and hands have no
limit. Room reads and move responses expose the stock count and the viewer's
own hand. The stock order and other hands stay in the stored state.

During turn reinforcements, a player may exchange one set of three cards with
matching or different symbols. Wild cards can stand for any symbol. The
exchange returns the cards to the bottom of the deck and awards 4, 6, 8, 10,
12, 15, then 20 armies per player, increasing by five thereafter. Each exchanged
territory the player owns also receives two armies immediately. The per-player
exchange counts and applied territory bonuses are public. The server commits
the exchange, army changes, and any resulting mission victory together.

Confirmed attacks, reinforcements, and movement can complete a mission.
Completing a mission records the winner, the winning objective, and the finish
time in the same transaction. An attack that conquers the last enemy territory
also wins: the victory records the completed mission when there is one, and
`world-domination` otherwise (`winner.kind`). When another player eliminates a mission's
target, the objective changes to 24 territories. If the holder already has
24, they win when their next turn starts and before receiving reinforcements.
Authorized players can reopen the finished board to see the result.

Automated combat, synchronized result reveal, start-of-turn reinforcement,
continent bonuses, card draws, captures, and exchanges, mission and world-domination victory, active-room discovery, room
closure, and movement coverage is deferred until requested.

Thousand (*Mil* in Spanish) is played with two standard decks and four jokers, for two to five
players. Jokers and red aces are wildcards (`isThousandWildcard`); black aces are
ordinary cards. The match row stores the complete state, including the stock order
and every hand. Room reads and move responses return only the viewer's table,
built by `toThousandMatchView`. It contains the viewer's own hand, card counts for
the other seats, the stock size, and the whole discard pile. `drawnCardIds`
lists the cards from the viewer's latest draw and stays empty for everyone
else, so other players never learn which card came from the stock. To decide who goes first, each eligible player draws one
card from a shuffled deck. Jokers rank highest, followed by A, K, Q, and so on
down to 2. Suits do not matter. Ties for the highest card advance only the tied
players to another draw. The winner's previous seat deals 12 cards to everyone
from a fresh shuffle and turns up the first discard. Turns pass in seat order.
On each turn, the player draws either the top card of the stock or the whole
discard pile, then discards any card from their hand. Each move checks the
match revision and turn step under the room lock. Laying down and adding cards
happen between the draw and the discard. Nobody can lay down during the first
lap, while `turnNumber` is at most the number of players. The first lay-down is
exactly three trios of exactly three cards, each three of a kind or a pair plus
one wildcard, and nothing else can be played that turn. From the next turn the
player can lay down groups of three or more cards and add cards to any group on
the table, their own or another player's. Every group keeps one rank and at
most one wildcard; wildcards stay on the table once played. The group rules
live in `getThousandGroupProblem` so the web app validates drafts the same way.
Building English decks and dealing hands around the table live in
`src/games/shared/cards`, and the suits, ranks, and card type come from
`@ludora/contracts/cards/english`, so other card games can reuse them.
A player who runs out of cards, by discarding the last one or by laying
everything down, wins and the match moves to `finished`. Scoring and rebuilding
an empty stock are not implemented yet.
Automated Thousand coverage is deferred until requested.

Deferred room coverage includes creation authorization, private reads, duplicate
joins, guest access, concurrent requests for the final seat, leaving, and host
transfers, as well as bans, invitation rotation, guest alias assignment,
presence, room expiration, host-only game selection, and match start with
player limits and concurrent joins, concurrent color selection, secret mission
dealing and visibility, synchronized opening rounds, territory allocation, and initial placement with concurrent
confirmations and invalid territory or army totals.

### Authentication and sessions

Passwords are sent to the API over HTTPS in production and hashed in Nest using
Argon2id. Password hashes are internal and never included in user responses.

Password registration alone does not issue a JWT. Successful email confirmation signs the
user in. Login with correct credentials and an unverified email returns enough
information to resume verification without automatically sending another email.

The API issues 30-minute JWT access tokens using the shared
`ACCESS_TOKEN_TTL_SECONDS` value. Next stores the access and refresh tokens in
HttpOnly cookies and attaches the bearer header on server-to-server requests.
Nest receives tokens from the Next server. The internal-request secret is
separate from user authentication and does not grant access to protected routes.

New JWTs include the ID of a persisted session. Each protected request verifies
the JWT and checks the session's ownership, expiration, revocation status, and
the verified user's current `authVersion` in PostgreSQL. Tokens issued before
session binding continue to use the user version check until expiration. Password
recovery and authenticated password changes increment this version, so previous
tokens fail on subsequent protected requests. Resetting a password does
not verify the email or issue a session.

`POST /auth/refresh` requires the internal request secret and the current refresh
token. The response includes `accessToken`, `refreshToken`, `idleExpiresAt`, and
`absoluteExpiresAt`, with `Cache-Control: no-store`. The API returns `409` with
`AUTH_REFRESH_TOKEN_ALREADY_ROTATED` for overlapping rotations and `401` for an
invalid or expired session. Next replaces both cookies when recovering from an
authentication failure during an account interaction.

`POST /auth/activity` uses the session ID from the verified JWT and accepts no
body. It extends the idle deadline to seven days after recorded activity, capped
at 30 days from session creation. The API records activity at most once every
five minutes per session. Refresh token rotation leaves both deadlines as they
were.

`POST /auth/logout` requires the internal request secret and accepts the refresh
token even after its access token expires. An already-rotated token can identify
the same session if logout overlaps with refresh. The endpoint returns
`{ "loggedOut": true }` for revocation, an already-revoked session, or an unknown
well-formed token.

When the refresh cookie is missing, Next calls `POST /auth/logout/current` with
the access JWT. The same JWT guard used by other protected routes validates the
token and the active session. The endpoint uses the verified `sid` claim and
returns `{ "loggedOut": true }` after revocation. It requires the internal request
secret and takes no body. Deploy this API endpoint before deploying the web
version that calls it.

### Google account resolution

The Google callback endpoint validates the authorization response and looks up the
stable provider identity. Linked accounts follow the same verified-email and JWT
rules as password login. An existing account with a matching email requires its
original sign-in method; it is never automatically linked to Google.

A new identity returns `nextStep: completeRegistration` and a short-lived
registration token so the next step can collect a nickname. No account is created
at this stage.

`POST /auth/oauth/register` validates that token and creates the user and provider
identity atomically. It returns `authenticated` and an access token when the
provider verified the email. Otherwise it returns `verifyEmail` and queues a
confirmation code. An address supplied by the caller is accepted only when the provider
supplied none; a supplied copy of the provider address must match it.

Next handles Google's browser redirect at `/api/auth/google/callback`. Temporary
authorization and registration tokens stay in HttpOnly cookies. The completion
page calls `POST /auth/oauth/registration-context` through Next to validate the
pending token before displaying its email. Only Nest verifies these tokens; no
JWT signing secret is shared with the browser or Next.

Social accounts initially have no password. Account settings offer a creation
link through the existing email-based password recovery flow. The email uses
creation wording when no password exists. Submitting the link creates the password
and invalidates previous sessions, while Google sign-in remains available.
Explicit account linking and Discord sign-in are later steps.

### Changing a password while signed in

`POST /auth/change-password` checks the current password and requires a different
new password. The guard supplies the verified user ID and authentication version.
`expectedUserId` must match that user ID before any password lookup.
The web app sends it to bind the change to the account displayed by the editor.
A conditional update checks that version and the password hash again, increments
`authVersion`, and invalidates pending reset links within the same transaction.
Competing changes cannot silently overwrite a newer credential.

The successful response contains replacement credentials for the same user. Next
replaces its HttpOnly session cookies to keep this browser signed in. Nest rejects
the previous credentials.
An incorrect current password returns `400` with `AUTH_CURRENT_PASSWORD_INVALID`.
Reusing it returns `400` with `AUTH_PASSWORD_UNCHANGED`. These are form errors, not
expired-session responses. A stale authentication version or account mismatch returns `401`.

`PasswordNotificationService` queues the notice in the same database transaction
as the password update. A worker sends it after commit. Password recovery uses
the same notification service. The account email is read-only.

### Nickname and password rules

`@ludora/contracts/auth` defines the limits shared by the API and the web forms.
Nicknames are normalized with NFKC, trimmed, and have inner whitespace collapsed
before validation. They must have 2 to 24 characters, use only letters, digits,
spaces, periods, hyphens, and underscores, and must not combine Latin, Greek, or
Cyrillic letters, which blocks lookalike impersonation such as a Cyrillic "а" in
"Ignacio". A `users_nickname_length_check` constraint enforces the length in
PostgreSQL. Passwords have 8 to 128 characters; login and password changes reject
longer input before hashing.

### Errors and rate limiting

Consumers use stable `errorCode` values, not English message text, to select UI
translations. Authentication definitions live in `auth/constants/auth-errors.ts`
and shared code identifiers in `@ludora/contracts/auth`. Common database and rate-limit
errors live in `common/constants/errors.ts`. The global Prisma filter translates
unique-constraint conflicts into `409` responses, distinguishing nickname and email.

### Trusted callers

`InternalRequestGuard` is registered globally with `APP_GUARD`. Every route
rejects requests without the internal secret with `403 Forbidden` and
`INTERNAL_REQUEST_UNTRUSTED`, so only the Next server can call the API. A route
opts out with `@AllowDirectAccess()`; today `GET /health` does, for the
platform health check, and `GET /events`, which browsers open with a ticket.
CORS is enabled only for `/events` and only for `WEB_ORIGIN`. Global guards run
before controller guards, so untrusted requests are rejected before rate-limit
writes or session lookups.

Authentication, profile, and room controllers apply `RateLimitGuard`. Policies are defined
in `src/config/rate-limit.ts`; a `429` response includes `RATE_LIMIT_EXCEEDED` and
`retryAfterSeconds`. Verification and recovery also have per-account waiting
periods in PostgreSQL, independent of request limits by client IP.

Each bucket belongs to one route and one tracker. The guard counts per account
(`user:<id>`) when `JwtAuthGuard` has already run, per room guest when the body
carries a valid `guestCredential`, and per client IP otherwise. Room and profile
routes therefore list `JwtAuthGuard` before `RateLimitGuard`, so players who share
a network keep separate budgets. Authentication routes keep the controller-level
guard and count per client IP, including brute-force-sensitive routes such as
`change-password`. Room polling routes (`GET /rooms/:roomId`, guest access, and
presence) allow 120 requests per minute per player. `POST /auth/login` also uses
`@AccountRateLimit()`: besides its per-IP limit, it allows 30 attempts per hour for
each normalized email, then blocks that email for 15 minutes. The limit is
generous so a stranger cannot keep an account locked, while distributed guessing
against one address still stops. Because guest credentials are
client-supplied, guest requests also count against a per-IP ceiling of 480
requests per minute and route, so rotating credentials cannot bypass the limit.

Next can forward an authenticated, validated client IP. Direct local requests use
their socket IP; Render web-service requests have a separate platform-header path.
These rules live in `ClientIpService` and `InternalRequestService`. The internal
secret authenticates this metadata and does not replace the user's JWT.

All API replicas share rate-limit counters in PostgreSQL. The guard keeps its
existing limits, rolling hit windows, and block durations. Nest hashes the
client tracker and route into a bucket key. PostgreSQL serializes updates for
that key and uses its own clock for expiry and `Retry-After`. Each running API
instance periodically removes expired buckets in batches, skipping rows locked
by other requests or cleanup runs. Apply the shared rate-limit migration before
starting the new API version. Once all replicas run it, they enforce the same
limits collectively.

## Email

`MailService.send()` is the common entry point for verification, recovery, and
password-change emails. At startup it validates `MAIL_PROVIDER` and only the
settings needed by that provider. Restart the API after changing environment
variables.

For local capture, use the configuration in `.env.example`:

```dotenv
MAIL_PROVIDER="smtp"
MAIL_FROM="Ludora <no-reply@ludora.test>"
SMTP_HOST="127.0.0.1"
SMTP_PORT="1025"
SMTP_SECURE="false"
```

Open Mailpit at `http://127.0.0.1:8025` to read verification codes, recovery links,
and password-change notifications. Mailpit does not deliver to a real inbox.
SMTP uses port `1025`; port `8025` is the browser interface.

For real delivery, verify `notifications.ludora.cl` in Resend and configure the
API environment with:

```dotenv
MAIL_PROVIDER="resend"
MAIL_FROM="Ludora <no-reply@notifications.ludora.cl>"
RESEND_API_KEY=""
```

Set the actual key only in the private API environment or the API host's secret
settings. Use a sending-only key restricted to the verified domain and separate
keys for development and production. Next does not need this key.

The Resend transport posts JSON to `https://api.resend.com/emails`, authenticates
with the bearer key, and requires both a successful HTTP response and a nonempty
submission ID. Network failures, timeouts, rejected requests, and invalid
responses fail the send operation. A submission ID confirms provider acceptance,
not inbox placement. Both transports use the configured 10-second timeouts;
the Resend request uses `AbortSignal.timeout()`.

Manage the sending domain's DNS through Cloudflare. Publish the SPF and DKIM
records generated by Resend. Configure DMARC Management for `ludora.cl`, using
the TXT record at `_dmarc.ludora.cl` and the `rua` destination generated by
Cloudflare. To let `notifications.ludora.cl` inherit this policy, remove the
initial monitoring-only TXT record at `_dmarc.notifications.ludora.cl` after
the parent policy is published. An explicit subdomain policy takes precedence
over the parent policy.

Start with `p=none` and inspect authentication results and aggregate reports
before tightening the policy. `p=none` requests no DMARC-specific quarantine or
rejection. Receiving email in an application inbox is a separate service from
sending email and from Cloudflare's DMARC report collection.

Verification and recovery credentials are stored as hashes. Registration and
resend queue the verification email in the same transaction as the code hash.
The response contains `verification.emailQueued: true` once the database has
committed. The worker sends eligible emails while Nest is running and retries
after failures or restarts. A user with an unverified account can sign in to
resume verification and request another code after the cooldown.

Recovery requests return `202` after the request has been saved in PostgreSQL.
Nest processes the queue while it is running, including after a restart. Delivery
can be attempted up to three times. Password creation and change notifications
are queued in the same database transaction as the password update and delivered
asynchronously.

SMTP username/password authentication is not implemented. The SMTP configuration
targets local Mailpit; real delivery uses Resend's HTTPS API.

## Tests and checks

Generate the Prisma client before checking a fresh checkout. Unit tests mock
persistence and external services; they do not require PostgreSQL or SMTP.
They cover OAuth account resolution, session-bound JWTs, password changes, and
recovery delivery retries across worker restarts.

```bash
pnpm --filter api test
pnpm --filter api test:watch
pnpm --filter api test:cov
pnpm --filter api lint
pnpm --filter api build
```

Run a focused test file:

```bash
pnpm --filter api test src/auth/services/auth.service.spec.ts
```

The separate API smoke suite boots `AppModule` against the configured database
and requires valid API environment configuration:

```bash
pnpm --filter api test:e2e
```

The smoke suite checks PostgreSQL connectivity through `/health` and confirms
that the root path returns `404`. It also checks that Nest preserves a request ID
from a trusted caller and generates an ID for other requests. The [web Playwright
suite](../web/README.md) exercises browser flows with the real API, PostgreSQL,
and Mailpit.

`test/fixtures/auth-fixture.mjs` is local-only support for that suite. It only
operates on temporary `e2e-…@example.test` accounts in a loopback development
database and is never imported by the application. It can remove those accounts,
expire their recovery links, or create expired test JWTs. Run the browser suite
rather than using fixture operations against ordinary accounts.

## Deployment notes

Ludora runs the API and PostgreSQL on Render and Next on Vercel. Set
`DATABASE_URL` on the Render API service to the database's internal URL when
both services share a region and account. Keep production credentials on their
respective hosts. Set `PASSWORD_RESET_URL` to the public HTTPS reset route.
Both hosts need the same `INTERNAL_API_SECRET`. JWT and verification secrets
stay with Nest. Set `WEB_ORIGIN` to the public web origin; browsers connect to
the API directly only for the event stream. `LISTEN` needs a direct database
connection, which Render's internal URL provides; a transaction-mode pooler would
break it. [Render Postgres connection options](https://render.com/docs/postgresql-creating-connecting#connect-to-your-database)

The service settings are declared in the root [`render.yaml`](../../render.yaml)
Blueprint: the `ludora-api` web service in Ohio with its build and start commands,
the `/health` check, a build filter that skips deploys for web-only or
documentation-only commits, and the environment variable names. Secrets use
`sync: false`, so their values stay in the Render dashboard and Blueprint syncs
never overwrite them. The `ludora-postgres` database is not declared in the
Blueprint; set `DATABASE_URL` to its internal URL in the dashboard.

The service root is the workspace root. Include the migration directories in the
branch Render deploys. The table lists the same commands for reference.

| Setting | Value |
| ------- | ----- |
| Build Command | `pnpm install --frozen-lockfile --prod=false && pnpm --filter api exec prisma generate --config prisma7.config.ts && pnpm --filter api build` |
| Pre-Deploy Command | `pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts` |
| Start Command | `pnpm --filter api start:prod` |

On a Free web service, configure the **Start Command** as shown below. Prisma
checks for pending migrations at each start, and the API starts after that
command succeeds. The paid pre-deploy step runs once per deployment.
[Render deploy commands](https://render.com/docs/deploys#deploy-steps)

```bash
pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts && pnpm --filter api start:prod
```

Review the deploy logs to confirm that Prisma applied all pending migrations or
reported none to apply. [Prisma migrate deploy](https://docs.prisma.io/docs/cli/migrate/deploy)

### Session cleanup

The API removes expired and revoked sessions on its own: `AuthSessionCleanupWorker`
runs at startup and every six hours, so no separate cron service is needed. Free
Render instances sleep when idle; the startup run covers each wake-up. Each run
deletes sessions whose idle or absolute deadline has passed, or whose revocation
has taken effect. PostgreSQL cascades the deletion to their refresh tokens.
Consumed tokens are retained for active sessions so reuse remains detectable.
Concurrent runs from several replicas are safe because each batch rechecks the
deadlines before deleting. The worker logs the number of deleted sessions when
there are any.

For a manual run against a database, build the API and use:

```bash
pnpm --filter api cleanup:auth-sessions
```

### Deployment checks

Verify client-IP handling, email delivery, and database access in the deployed
environment. Configure Render's health check path as `/health`. The mail workers
start with Nest and require no separate service. Verify the shared rate-limit
migration and keep a usable [database backup](docs/postgresql-backup.md).

### Observability

Render receives JSON events from the API on standard output. For calls from Next
that bypass its fetch cache, search Vercel and Render for the same `requestId`.
Next sends it in `x-ludora-request-id`. The API accepts UUIDv4 values from trusted
internal requests and generates its own ID for other requests. It returns the
ID in the response header.

| Event | What to inspect |
| ----- | --------------- |
| `http.request` | `method`, matched route, HTTP `statusCode`, `outcome`, and total `durationMs` in Nest. Count completed events with `statusCode: 429` per route for rate-limit volume. |
| `dependency` | `dependency`, `operation`, `outcome`, and `durationMs` for Google discovery and code exchange, or for mail submission to Resend/SMTP. A worker submission runs outside the original HTTP request and has no `requestId`. |
| `auth.refresh` | `outcome` of `renewed`, `already_rotated`, `invalid`, `reuse_revoked`, or `error`. A revoked, expired, or otherwise invalid refresh token is counted as `invalid`. `reuse_revoked` means the reuse-triggered revocation committed. |

`http.request` also includes `databaseQueryCount` and `databaseDurationMs` for
completed Prisma queries observed during the request. The second value sums SQL
durations, so it can exceed elapsed request time when queries overlap. The
events omit SQL, query parameters, request bodies, credentials, and personal
identifiers. Request IDs are diagnostic IDs. Count and aggregate these events
in the log platform to track volume and latency.

The API smoke suite covers request ID handling. Dedicated assertions for timing,
`429` records, refresh outcome logs, and shared rate-limit behavior across
replicas are deferred.
