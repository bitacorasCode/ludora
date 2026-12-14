# Authentication and accounts

How sessions, sign-in methods, passwords, email, and trusted calls work across
the web app and the API. Data-access invariants are in
[apps/api/ARCHITECTURE.md](../apps/api/ARCHITECTURE.md).

## Request path

```text
Browser → Next Server Action or Route Handler → Nest API → PostgreSQL
```

Forms validate with React Hook Form and Zod, Server Actions validate again and
check the API response, and Nest validates input and authorization. Browsers
never call Nest directly, except for the [event stream](realtime.md).

## Sessions

- Nest issues 30-minute JWT access tokens bound to a persisted session, plus a
  refresh token. Each protected request checks the session's owner, deadlines,
  revocation, and the user's current `authVersion`.
- Next keeps both tokens in separate `HttpOnly`, `SameSite=Lax` cookies,
  `Secure` in production, where the refresh cookie uses the `__Host-` prefix.
  Next attaches the bearer token on server-to-server requests.
- Sessions expire after seven days without activity, capped at 30 days from
  creation. A visible account tab reports activity at most every five minutes;
  a report can rotate credentials when the access token has ten minutes left or
  less.
- `POST /auth/refresh` rotates both tokens. Overlapping rotations get `409`
  with `AUTH_REFRESH_TOKEN_ALREADY_ROTATED` instead of a logout. An invalid
  refresh token clears the cookies; service failures keep them.
- Logout revokes the session with the refresh token, or with the access token
  when the refresh cookie is missing, before expiring both cookies.
- `AuthSessionCleanupWorker` deletes expired and revoked sessions at startup
  and every six hours.

### Recovery in the browser

- `getCurrentUser()` validates `/auth/me` once per server render. Authentication
  failures return `null`; connection failures and invalid responses stay
  errors instead of turning into guest access.
- With a refresh cookie but no valid access token, protected pages and guest
  pages attempt renewal before deciding; temporary failures show a retry.
  Private data goes behind `AccountAccess` and a local `Suspense` boundary;
  guest-only content behind `GuestOnly`.
- During interactions, `SessionBoundary` shares one refresh attempt per page and
  `useProtectedRequest` retries the operation once after a confirmed
  authentication rejection.
- Browser calls that write session cookies share a Web Lock across tabs, so two
  tabs never rotate the same refresh token at once.
- Creating or ending a session updates a revision cookie; other tabs notice it
  through local storage and refresh, so the header stays in sync.
- Server code around request APIs and `fetch` calls `unstable_rethrow` before
  handling errors, so redirects and prerender signals are not mistaken for
  outages.

## Registration and email verification

Password registration creates an unverified account and queues a verification
code in the same transaction; it does not sign the user in. Confirming the code
creates the session. Logging in with valid credentials to an unverified account
resumes verification. Nicknames and email addresses are normalized the same way
by both apps.

Nicknames have 2 to 24 characters after NFKC normalization and whitespace
cleanup, allow letters, digits, spaces, periods, hyphens, and underscores, and
cannot mix Latin, Greek, or Cyrillic letters, which blocks lookalike names.
Passwords have 8 to 128 characters. The shared limits live in
`@ludora/contracts/auth`.

## Google sign-in

1. A Server Action asks Nest for the authorization URL and stores the signed
   flow token, state, and locale in an HttpOnly cookie.
2. `/api/auth/google/callback` checks the state, stages the response in a
   short-lived cookie, and redirects to `/complete-google-auth`.
3. That page takes the session lock and asks Nest to validate the response. A
   linked account signs in or resumes email verification. A new identity gets a
   registration cookie and chooses a nickname at `/complete-registration`.

Configure Google's redirect URI to match `GOOGLE_REDIRECT_URI`; locally it is
`http://localhost:3000/api/auth/google/callback`.

A matching email never links an existing account automatically; the user must
use the original sign-in method. Provider emails cannot be edited; when the
provider gives none, Ludora collects and verifies one. Cancellation, temporary
unavailability, and expired attempts appear above the Google button.

## Passwords

- **Recovery** always answers with the same confirmation, so it does not reveal
  whether an account exists. Reset links are single-use and expire, and the
  reset page uses `noindex` and `no-referrer`. Resetting invalidates previous
  sessions and returns to login without signing in.
- **First password** for accounts created with Google: account settings offer
  **Request link**, which sends the recovery email to the session's own
  address with creation wording.
- **Changing the password** requires the current one and a different new one.
  `expectedUserId` binds the change to the account shown in the editor. The
  response carries replacement credentials, so this browser stays signed in
  while other sessions and pending reset links are invalidated. Wrong or reused
  passwords are field errors (`AUTH_CURRENT_PASSWORD_INVALID`,
  `AUTH_PASSWORD_UNCHANGED`), not expired sessions.

The account email is read-only.

## Profile

The profile page reads `GET /profile` on the Next server; the browser calls
`GET /api/profile` only to retry. Saving sends `expectedUserId`, which Nest
compares with the JWT before writing. A successful save updates open tabs
through the `ludora:profile:<user-id>` storage entry, but the server stays the
source of truth.

## Email

`MailService` sends verification, recovery, and password-change emails through
the provider chosen by `MAIL_PROVIDER`:

- `smtp` targets local Mailpit (<http://localhost:8025>), which captures mail
  without delivering it.
- `resend` posts to Resend's HTTPS API from the verified
  `notifications.ludora.cl` domain. Use a sending-only key per environment;
  Next never needs it.

Emails are queued in the same transaction as the change that triggers them, and
workers deliver them after commit, retrying after failures or restarts.
Recovery requests answer `202` once saved. The sending domain's SPF, DKIM, and
DMARC records are managed in Cloudflare; DMARC starts at `p=none` while reports
are reviewed.

## Trusted callers and rate limits

- `InternalRequestGuard` rejects every request without the shared
  `INTERNAL_API_SECRET` (`403`, `INTERNAL_REQUEST_UNTRUSTED`), so only the Next
  server reaches the API. `@AllowDirectAccess()` opts out a route; only
  `GET /health` and `GET /events` do. The secret authenticates the forwarded
  client IP, never the user.
- `RateLimitGuard` counts per account when a JWT is present, per room guest
  with a valid guest credential, and per client IP otherwise. Room polling
  routes allow 120 requests per minute per player, and guest requests also
  share a per-IP ceiling so rotating credentials cannot bypass the limit.
  Login also allows 30 attempts per hour per email before blocking that email
  for 15 minutes. A `429` includes `RATE_LIMIT_EXCEEDED` and
  `retryAfterSeconds`.
- Counters live in PostgreSQL, so every API replica enforces the same limits.
- Clients pick translations from stable `errorCode` values, never message text.
