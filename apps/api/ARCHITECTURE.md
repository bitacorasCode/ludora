# Data access architecture

## Imports and indexes

- Use `index.ts` as a folder entry point when it groups related exports and
  simplifies its consumers, as with the authentication DTOs.
- Declare exports explicitly and use `export type` or `import type` for symbols
  that only represent types.
- Within a folder, import dependencies directly from neighboring files. Avoid
  importing an index that also exports the consumer.
- Keep the explicit filename and `.js` extension in relative imports for NodeNext.
- Review transitive dependencies when extending an index: re-exporting a module
  can also load its dependencies and introduce a cycle.
- Shared guards, request services, and constant catalogs have category indexes.
  Module classes keep explicit file imports rather than sharing an index with
  their own providers.

## Nest module boundaries

- `providers` registers the dependencies that Nest creates within a module.
- `imports` grants access to providers exported by other Nest modules.
- `exports` exposes selected providers or re-exports imported Nest modules.
- JavaScript imports and index exports make symbols available to a source file;
  Nest module metadata controls whether those dependencies can be injected.

For example, `ClientIpModule` registers and exports `InternalRequestService`.
`AppModule` imports `ClientIpModule`, so the global `InternalRequestGuard` can
inject the existing service without registering it again.

## Cryptographic configuration

Shared algorithm and encoding names are declared in `common/constants/crypto.ts`.
The opaque token helper centralizes the size, encoding, and hashing of random
credentials. Each flow controls its own expiration and validation rules.
Internal authentication converts the secret to UTF-8 bytes to compare its exact
text representation.

## Responsibilities

| Layer              | Responsibility                                                            |
| ------------------ | ------------------------------------------------------------------------- |
| Controller and DTO | Receive HTTP requests, validate input, and delegate the use case.         |
| Service            | Apply rules, normalize data, and coordinate operations.                   |
| Repository         | Run Prisma queries within the module that owns the data.                  |
| PrismaService      | Create the client and its pool, and initialize and close their resources. |

`UsersRepository` centralizes user queries.
`EmailVerificationRepository` centralizes email verification queries.
`PasswordResetRepository` centralizes password recovery queries.
Repositories are internal providers of their modules; other modules use their
public services.

For example, `UsersService.create()` normalizes the nickname and email, then
delegates persistence to `UsersRepository.create()`.

## Rooms and games

`RoomsModule` owns room membership, host controls, invitations, presence, and
the selected game and active match IDs. It exports services for room access
and lifecycle operations. A game action asks the room service to lock the
room and verify the current match and member before changing game state.

`GamesModule` imports the rooms module and the concrete game modules.
`RoomMatchesService` uses the selected game ID to initialize a match and
compose the existing room response with state visible to the requesting
member. Match creation and room activation commit in the same transaction
while holding the room lock. The selection stays locked during a match.

Each game module owns its action endpoints, validation, and rules. It imports
`MatchStateModule` from `games/shared`, whose `MatchStateService` creates
matches, reads one member's view, and applies moves: it locks the room,
rejects finished matches, stores the new state, and records the finish in the
same transaction. `RoomMatchRepository` reads and writes `room_matches` rows
filtered by `gameId`. The stored state keeps every hand and secret mission;
each game's `toView` returns only the requesting player's own.
To add a game, register its catalog entry and module and wire its service in
`RoomMatchesService`. Describe its state with a `MatchGame` and keep its action
endpoints and rules in the new game module.

`MatchStateService.applyMove` also emits a `match_updates` notification inside
the move's transaction, so every game publishes changes without extra code.
`MatchEventsListener`, exported by `MatchStateModule`, keeps a dedicated `pg`
connection with `LISTEN`; Prisma's pooled connections cannot hold a subscription.

`EventsModule` owns the browser-facing event stream. `EventTicketService` signs
room tickets with `JwtService` under its own audience, `EventsController` issues
them through internal routes after `RoomsService.assertMember`, and
`EventStreamService` turns listener notices for the ticket's room into
server-sent events. `GET /events` is the only route browsers call directly, so it
is the only one with `@AllowDirectAccess()` besides `/health`, and `main.ts`
limits CORS to it. Events never carry match state: they tell players to read
their own view through the usual authenticated routes. Chat and lobby events can
join the same stream later.

Automated coverage of module wiring and the composed room and match responses
is deferred until requested.

## Transactions

The service coordinating a use case opens its transaction with
`PrismaService.$transaction()`. All participating services and repositories receive
the same `Prisma.TransactionClient` through the `transaction` argument.

- `AuthService` coordinates creation of the user and their verification.
- `OAuthAccountService` coordinates creation of the user, external identity,
  and email verification state in a single transaction.
- `EmailVerificationService` coordinates code consumption and account activation.
- Account activation goes through `UsersService` and `UsersRepository`.
- Reserving an attempt and consuming a code require an explicit transaction.
- Resending reserves `lastSentAt` with a conditional update and renews the code
  within the same transaction. That lock also coordinates concurrent resends
  and email confirmation.
- `lastSentAt` records when delivery was queued. Each resend uses a new delivery
  ID to derive a code, renews its expiration, and resets its verification attempts
  while keeping the same verification identifier.
- During confirmation, validation errors are thrown after the transaction
  finishes so failed attempts remain recorded.
- Registration and resend persist their delivery job in the same row and
  transaction as the verification code hash. The worker contacts the mail
  provider after those transactions commit.
- Refresh token rotation conditionally consumes the previous token and stores its
  replacement in the same transaction as signing the new access token. Requests
  that lose a concurrent rotation or arrive within five seconds of consumption
  receive a conflict. Later reuse revokes the session before the service reports
  an authentication error. Database-backed tests for concurrent consumption,
  rollback, and revocation are deferred until requested.
- Logout uses a conditional update to revoke the session. The refresh-token path
  looks up the session by the token's hash and accepts consumed tokens so a
  concurrent rotation cannot prevent logout. The access-token path uses the
  session ID provided by the JWT guard. Coverage of repeated logout and
  access-token-only revocation is deferred until requested.
- Session activity reuses the absolute deadline read by the JWT guard. A valid
  request makes one Prisma read and one conditional update of `lastActiveAt` and
  `idleExpiresAt`. The update rechecks session validity and the activity cutoff so
  simultaneous requests from different tabs share the same write limit. Coverage
  of the guard's session context, concurrent activity, and the absolute deadline
  cap is deferred until requested.

Services own process decisions. Repositories receive prepared data, timestamps,
and limits to build the corresponding queries.

## Authentication session cleanup

The scheduled job uses a standalone Nest application context with the existing
Prisma provider and session repository. Each batch selects up to 500 session IDs
and repeats the eligibility filter when deleting them. A concurrent activity
update can therefore preserve a session that is still eligible for renewal.
Each run uses a fixed cutoff so sessions that expire during the run are handled
by a later run.

The job only deletes from `auth_sessions`. The existing foreign key cascades to
`refresh_tokens`, so active sessions retain their consumed token hashes for
reuse detection. Re-running an interrupted job picks up remaining eligible
sessions. Database-backed coverage for cascade deletion, concurrent activity,
and retention of consumed tokens is deferred until requested.

## Reads and responses

Public user reads select `id`, `nickname`, `email`, and `createdAt`. User creation
also returns `authVersion` and `emailVerifiedAt` for internal authentication.
The email lookup used for password authentication includes the password hash.
HTTP responses explicitly project the fields they expose.

The dedicated current-user read selects the optional profile's avatar preset and
the password hash for internal capability detection. `GET /auth/me` removes the
hash, flattens the preset to nullable `avatarPresetId`, and exposes only a boolean
`hasPassword` for account settings. This capability follows the stored credential,
not the provider used to sign in. Other public user selections keep their existing
response fields. The email is account data and is not part of the profile response.

Login checks the password before returning the next step:

- `authenticated` includes the JWT and the public fields of the verified user.
- `verifyEmail` includes only the verification identifier, its expiration, and
  the next available resend time. It does not create a session.

`EmailVerificationService.getPending()` queries the repository using the unique
user identifier and requires the email to remain unverified. Resuming this flow
is a read: it does not renew the code, send email, or change attempts or waiting
periods. The read includes expired verifications so the existing resend flow
remains available.
If no pending verification is found, login keeps the unverified-email error
and does not issue a JWT. A concurrent confirmation can make this read stale;
the client can repeat login without bypassing verification.

## OAuth account resolution

`POST /auth/google/callback` accepts the signed authorization context and the
original callback query parameters through a strict DTO. It requires a trusted
internal request and the login rate limit. `GoogleAuthService` validates the
provider response before `OAuthAccountService` resolves the Ludora account.
`OAuthAccountService` uses the same sign-in and registration responses as
password-based authentication through `AuthService`.

Identity lookup uses `(provider, providerUserId)`. A linked identity loads its
existing user and shares the usual login response: verified users receive a JWT,
while unverified users can resume their existing email verification. Provider
email changes do not change the account email or its verification status.

An unlinked identity whose email is already registered returns
`AUTH_OAUTH_ACCOUNT_LINK_REQUIRED`. Matching emails never link accounts
automatically. The collision lookup selects only the existing user identifier.

Other identities return `completeRegistration` with a signed `registrationToken`,
its expiration, and the provider email and verification flag. This preparation
creates no user or identity and reserves no email or nickname. Missing or
unverified provider email remains explicitly unverified for the registration
completion step.

`OAuthFlowTokenService` shares timestamp and signing logic across the authorization
and registration contexts. They use separate audiences (`ludora-oauth-flow` and
`ludora-oauth-registration`) and independently configured expiration periods.
Registration tokens cannot be used as session or authorization-flow tokens.

### OAuth registration completion

`POST /auth/oauth/register` requires a trusted internal request and the registration
rate limit. Its strict DTO accepts `registrationToken`, `nickname`, and an optional
`email`; nickname validation reuses the password-registration schema. Verification
checks the registration audience, signature, expiration, and identity payload.

The provider email is authoritative for this attempt. A supplied address must
match it. When the provider supplied no email, the caller must provide one and
verify it through Ludora. The client cannot supply an `emailVerified` flag or a
password. Social accounts are created with a null password hash.

`OAuthAccountService` rechecks identity and email conflicts inside the
transaction, then creates the user and provider identity together. The user insert
sets `emailVerifiedAt` when the provider verified the account email and returns
the authentication fields needed to continue. Other addresses receive a pending
email verification record in the same transaction. Unique constraints protect
concurrent requests. A provider-identity constraint violation returns
`AUTH_OAUTH_IDENTITY_ALREADY_LINKED` and rolls back the competing user creation.
An already-linked identity cannot reuse a registration grant to issue sessions.

After commit, verified accounts receive the usual authenticated response. Other
accounts return `verifyEmail` and queued delivery metadata. Delivery failure
leaves the account available for the existing resend flow.
Local and OAuth registration share public-user projection and email-delivery
response formatting, excluding password hashes and authentication versions.

### Browser callback and registration context

Next stores the signed authorization context, expected state, and locale in an
HttpOnly cookie. Its `/api/auth/google/callback` Route Handler checks the browser
state before consuming that cookie, then sends the original response parameters
to Nest. Nest still validates the signed context, state, nonce, PKCE, and provider
response. A cancelled provider authorization has its own error code.

Authenticated responses become a Next session cookie. Pending registrations use
a separate HttpOnly cookie; tokens never appear in application URLs or client
component props. A missing or mismatched callback state does not consume the
browser's active flow. Callback redirects use fixed local destinations and
`no-store` and `no-referrer` response headers.

`POST /auth/oauth/registration-context` requires the internal guard and login rate
limit. It verifies the registration JWT and returns only its email, verification
flag, and expiration, with no database mutation. Next uses this endpoint to render
the nickname form without decoding or trusting an unverified token. Submission
validates the token again through `POST /auth/oauth/register`; the preview is not
an authorization grant or a reservation.

The web completion form collects a nickname and requests an email only when the
provider supplied none. Successful creation opens the usual session or continues
the existing email-verification flow. Authenticated account linking and Discord
sign-in remain subsequent steps.

Focused service tests cover login by stable provider identity, verified Google
registration without a local password, and rejection of existing-email collisions.
Google verification is mocked in these tests. Real provider integration, grant
expiration/audience checks, and database concurrency remain outside that coverage.

## Authentication version

`User.authVersion` is an internal counter stored in `users.auth_version` with an
initial value of zero. JWTs include this version alongside the user identifier.
JWTs also require the session ID in `sid`. After verifying the signature and
payload, `JwtAuthGuard` checks that the session belongs to the subject, has not
expired or been revoked, and matches the current version of a verified user.
This check reads PostgreSQL on each protected request.

`UsersRepository.updatePassword()` requires a transaction and changes the
password hash and increments `authVersion` in one update. Once that transaction
commits, JWTs carrying an earlier version are rejected on subsequent requests.
Requests already authorized before the commit may still finish.

Login signs the version read together with the password hash it verified. It
must not reload a newer version after checking an older password. Email
confirmation reads the internal authentication fields after confirmation.
The public user selection remains unchanged and excludes the counter.

JWTs without `authVersion` are rejected.

Authentication tests cover session creation during credential issuance and
guard rejection after revocation.

## Authenticated password changes

`POST /auth/change-password` requires `currentPassword`, `password`, and
`expectedUserId`. It requires `JwtAuthGuard` plus the dedicated rate limit. The
guard provides the verified user ID and `authVersion`. `PasswordChangeService`
rejects an account mismatch before loading password credentials, then verifies the
current password, rejects an unchanged password, and computes the new hash before
the transaction.

Inside the transaction, pending reset rows are removed first, matching recovery's
reset-row-before-user-row lock order. `UsersRepository.changePasswordIfCurrent()`
then updates the verified user only when the expected hash and authentication
version still match. `updateManyAndReturn()` increments the version atomically
and returns the row used to create the replacement session. An empty result
causes a stale-authentication error and rolls back the reset-row deletion.

The transaction also queues the password-change notice, creates a replacement
session, and signs its JWT using the updated version. The notification worker
sends the notice after commit. Next validates the response's user identifier
before replacing its HttpOnly session cookies. The current browser stays signed
in, and Nest rejects previously issued tokens. An incorrect current password
returns `400` as a form error. The account email is read-only.

Both password changes and profile saves require `expectedUserId` as a UUID.
Body validation returns `400` for a missing or invalid UUID. A valid UUID that
differs from the authenticated user ID returns `401`. Coverage of the required
account ID for both writes is deferred until requested.

Coverage of the returned password-update projection, stale-update rollback, and
initial OAuth verification state is deferred until requested.

## Password recovery model

`PasswordResetTokenService.createForJob(jobId)` derives a `base64url` token with
HMAC-SHA-256 using a password recovery key derived from `JWT_SECRET`. The same
job ID and key produce the same token after a retry or restart. The email link
carries the token, and PostgreSQL stores its hexadecimal SHA-256 hash.
`hash(token)` recomputes that hash when looking up a submitted link.

`PasswordReset` defines at most one request per user. When the worker reserves
the request, `PasswordRecoveryService` sets the expiration to 30 minutes after
the reservation. Renewal replaces the hash and expiration, invalidating the
previous link. As in email verification, `lastSentAt` records when delivery was
reserved.

Consumption must conditionally delete the request by hash and expiration within
the same transaction that changes the password. It may proceed only if one row
was deleted. This prevents reuse and concurrent consumption of the same link.

`PasswordResetRepository.reserveRequest()` attempts insertion while skipping
duplicates. If a request already exists, it renews it only when `lastSentAt`
satisfies the supplied time limit. Both reservation and consumption require the
service to pass a transaction. Lookup by hash selects the user ID, expiration,
and previous password hash. The presence of a previous hash determines the
wording of the notice sent after a successful reset.

The service must calculate `lastSentAt` and the reservation cutoff from the same
instant. To consume a token, it must capture the current time inside the
transaction, after hashing the new password.

## Requesting a recovery link

`POST /auth/forgot-password` is a public endpoint that accepts a JSON body with
only `email`. `forgotPasswordSchema` reuses the shared email schema to trim,
lowercase, and validate the address. The global `StandardSchemaValidationPipe`
rejects missing or invalid emails and unexpected fields with `400 Bad Request`.

Requests that pass validation and rate limiting are saved to
`password_recovery_jobs`. Once PostgreSQL confirms the write, the API responds
with `202 Accepted` and `{ "accepted": true }`. The response stays the same for
unknown accounts, accounts within their waiting period, and mail provider
failures. It never includes a token or link.

The controller delegates directly to `PasswordRecoveryService`. Its
`AUTH_RATE_LIMIT_CONFIG.forgotPassword` policy allows five requests per client IP
within 15 minutes, followed by a 15-minute block when exceeded. The existing
`RateLimitGuard` returns `429 Too Many Requests`, `RATE_LIMIT_EXCEEDED`, and
`retryAfterSeconds`. This is separate from the reservation waiting period per
account.

Nest polls the queue every two seconds between batches. A conditional update
claims a job for one minute so multiple instances can process the same queue.
Once a claim expires, another worker can resume it. Workers try delivery up to
three times with a 30-second retry delay and discard jobs older than 30 minutes.
Completing or discarding a job removes its queued email address.

The worker looks up the user and reserves the recovery request with the existing
60-second per-account waiting period. The reservation and the job's prepared
marker commit together. Before sending a retry, the worker checks that the
original reservation is still valid. Resend receives the job ID as its
idempotency key on every attempt, so it can deduplicate a retry after accepting
an earlier submission. Worker logs omit email addresses, links, and tokens.
Coverage of idempotency across recovery retries is deferred until requested.

The same flow can establish the first password for an account created through an
external provider. The mail subject and request description distinguish creation
from reset using the stored password state, without accepting a caller-supplied
intent. Token issuance, waiting periods, consumption, authentication-version
updates, and the password-change notification remain shared. Provider identities
are not modified, so external sign-in remains available after adding a password.

Focused tests cover current-user capability projection without hash disclosure,
creation/reset email links, and establishing the first password through recovery.

`PASSWORD_RESET_URL` is a complete URL from trusted configuration. Locally, it
points to `http://localhost:3000/reset-password`, leaving language selection to
the Next proxy. Both apps share `parseHttpUrl()` validation; recovery additionally
rejects an initial query or fragment. The token is added with `URLSearchParams`.
Production requires HTTPS. HTTP is allowed only for loopback hosts during
development and tests.

Pending jobs survive a restart or deployment. The worker resumes them when Nest
starts and PostgreSQL becomes available.

## Resetting a password

`POST /auth/reset-password` accepts only `token` and `password` in its JSON body.
The DTO requires a nonempty base64url token and reuses the password minimum from
`AUTH_VALIDATION`. Password confirmation belongs to the web form and is not
part of this endpoint's body.

`PasswordRecoveryService.reset()` hashes the token and checks its stored
expiration before hashing the new password with `PasswordService`. Argon2 runs
outside the database transaction to keep locks short.

The service then opens one transaction. The repository conditionally consumes
the token using its hash and a fresh timestamp, and the user repository updates
the password hash and authentication version within that same transaction. If
consumption fails or the password update throws, the transaction rolls back.
Two concurrent submissions of the same link cannot both consume it.

The endpoint returns `200 OK` with `{ "reset": true }` only after commit. Unrecognized,
expired, renewed, or consumed links receive `400 Bad Request` with the shared
`AUTH_PASSWORD_RESET_INVALID` code. Invalid body shapes are rejected by the
global validation pipe. The endpoint's rate limit is five requests per client IP
within 15 minutes, with a 15-minute block when exceeded.

Resetting the password does not mark the email as verified and does not issue a
JWT. The user must sign in through the usual login flow afterward.

### Password change notification

`PasswordNotificationService` queues the email in PostgreSQL in the same
transaction as the password update. Password recovery and authenticated password
changes use the same queue. A rollback also rolls back the queued job. The job
stores the user ID and whether this was the first password. Recovery determines
that flag from the previous password hash, and the worker retrieves the recipient
from the user record. The reset endpoint still returns only `{ "reset": true }`.

The English template tells the user that the password was created or changed,
that previous sessions are invalid, and what to do if they did not make the change.
It includes no password, hash, token, or recovery link.

The HTTP request waits for the database commit. The worker submits the email
separately, including after a restart. It leases each job for one minute and
can retry delivery after 30 seconds, up to three attempts and within 24 hours of
queuing the job. Resend receives the same idempotency key across attempts.
Delivery failures are logged without recipient details or credentials. The worker
removes completed and expired jobs and jobs that have reached the retry limit.

Updating the password-service mocks and covering atomic enqueueing, worker restart,
and delivery retries are deferred until requested.

## Verification mail queue

An email verification row holds at most one queued or leased delivery. Resending
replaces the delivery ID and availability time atomically with the new code hash.
The response acknowledges the queue through `emailQueued: true`.

`EmailVerificationWorker` and the recovery worker share the polling loop. A worker
conditionally reserves the delivery for one minute, using the delivery ID and
attempt counter to guard subsequent updates. Before sending, it rechecks that the
reservation is current, the account is still unverified, and the code has time
remaining. It derives the same code using the delivery ID and verification secret
and checks it against the stored hash. This keeps raw codes out of PostgreSQL.

Failures can be retried after 30 seconds, up to three total attempts before the
code expires. The worker clears availability after completion, expiry, or retry
exhaustion. Resend uses the delivery ID as its idempotency key across attempts.
An email already submitted to a provider may arrive after a subsequent resend.
The verification row always validates the latest code generation. Coverage of
worker restart, concurrent claims, and resend during delivery is deferred until
requested.

## Mail transport

Authentication services use `MailService.send()` for all outgoing emails.
`MAIL_PROVIDER` explicitly selects `smtp` or `resend`, independently of `NODE_ENV`.
The constructor validates only the selected provider's settings and prepares its
transport. Configuration failures prevent the API from starting.

SMTP uses Nodemailer with local Mailpit. Resend uses the HTTPS send-email endpoint
with a sending key held only by Nest. Successful Resend submission requires a
successful HTTP response and a nonempty submission ID; this confirms acceptance
by the provider, not inbox placement. Network errors, rejected requests, timeouts,
and invalid responses propagate to the calling service's existing error handling.

The authentication mail workers own their persistent retries. The Resend
transport forwards an optional idempotency key from the caller. SMTP can deliver
duplicates when an earlier attempt has an uncertain result.

The workers log scheduled retries at warning level. They log an error when a
delivery reaches the attempt limit or its next retry would exceed the deadline.
The logger context identifies the queue. Messages omit recipients, tokens, and
provider response details.

When a worker claims the oldest ready job, it checks how long the job was
eligible for processing before the claim. A wait of at least one minute
triggers a warning with the wait time, limited to one warning per queue per
process every five minutes. Scheduled retries and active claims become eligible
when their availability timestamp is reached. The check uses the existing
claim query. Coverage of the warning threshold and interval is deferred until
requested.
