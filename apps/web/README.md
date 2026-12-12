# Ludora Web

The Ludora web application uses Next.js App Router, React, TypeScript,
next-intl, Tailwind CSS, and shadcn/ui. Nest owns the business API and PostgreSQL
persistence; Next provides the interface and the server boundary used by the
browser to access that API.

Start with the [monorepo README](../../README.md) to install dependencies,
configure the environment, start PostgreSQL and Mailpit, and apply migrations.
See the [API README](../api/README.md) for backend commands and configuration.

## Current scope

- Registration with email verification and verification-code resend.
- Login, logout, protected account routes, and recovery from an expired session.
- Password recovery and reset, including revocation of previous sessions.
- A persisted profile with preset avatars, an initial fallback, and a biography.
- English and Spanish interfaces, light and dark themes, and reusable form,
  feedback, navigation, and loading components.
- Games, ranking, and account activity pages with empty states. A playable game,
  matchmaking, chat, and competitive rankings are not implemented yet.

Account settings display the authenticated user's private, read-only email address
and allow changing the password. Email changes are not supported. The header shows
the user's nickname and a small circular profile avatar, falling back to an initial.

## Development commands

Run these commands from the monorepo root:

| Task                         | Command                           |
| ---------------------------- | --------------------------------- |
| Start development            | `pnpm --filter web dev`           |
| Build for production         | `pnpm --filter web build`         |
| Start the production build   | `pnpm --filter web start`         |
| Check lint rules             | `pnpm --filter web lint`          |
| Fix supported lint issues    | `pnpm --filter web lint:fix`      |
| Run unit and component tests | `pnpm --filter web test`          |
| Generate coverage reports    | `pnpm --filter web test:coverage` |
| Run browser tests            | `pnpm --filter web test:e2e`      |

Development and production servers use port `3000` by default. The API normally
runs separately on `3001`. `start` requires a successful `build` first.

To generate the Next route types and run TypeScript without creating a build:

```bash
pnpm --filter web exec next typegen
pnpm --filter web exec tsc --noEmit
```

## Environment

Copy [`.env.example`](.env.example) to `.env.local` inside `apps/web` and follow
the shared-secret instructions in the root README.

| Variable              | Purpose                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `API_URL`             | Origin of the Nest API. Local development uses `http://localhost:3001`; production requires HTTPS.                  |
| `INTERNAL_API_SECRET` | The same 64-character hexadecimal secret configured in the API. Next uses it for trusted server-to-server requests. |
| `SITE_URL`            | Public origin used for absolute URLs in `robots.txt` and `sitemap.xml`. On Vercel it falls back to the production domain. |

These variables are server-only. Do not prefix them with `NEXT_PUBLIC_` or import
their configuration into Client Components. The shared secret and the user's
JWT are attached to requests from the Next server to Nest, not to browser
requests.

The API URL rejects credentials and unsupported protocols. HTTP is allowed only
for loopback hosts in development and tests. Next manages `NODE_ENV`; Vercel
provides `VERCEL` in its environment. In production on Vercel, the API client
forwards the validated platform client IP together with the internal secret.

## Source organization

```text
src/
├── app/
│   ├── [locale]/        # Localized pages, layouts, loading and error boundaries
│   │   ├── (auth)/      # Auth route group; does not add a URL segment
│   │   ├── _components/ # Components owned by the localized application shell
│   │   └── account/     # Protected account pages
│   ├── _providers/      # Application providers
│   └── api/profile/     # Browser-facing profile read handler
├── components/          # Shared presentation and interaction components
├── config/              # App-owned route, environment, theme, and form catalogs
├── features/            # Feature UI, hooks, actions, validation, and API adapters
├── hooks/               # Reusable client hooks
├── i18n/                # Locale routing, request configuration, and navigation
├── lib/                 # API, auth, session, storage, validation, and utilities
└── messages/            # en.json and es.json
```

Keep route-specific orchestration in `app`, feature behavior in its feature,
and reusable presentation in `components`. Export a feature's public interface
from its root `index.ts`; keep internal dependencies direct to avoid circular
imports. Server-only modules use `server-only` and must stay out of client import
graphs.

## Branding

The logo artwork and its light and dark palettes live in
[`ludora-logo.tsx`](src/components/branding/ludora-logo.tsx). The header renders
the component directly. The favicons and standalone logos in `public/branding`
are generated from the same component.

After updating the artwork or palette, run the following from the monorepo root:

```bash
pnpm --filter web branding:generate
```

Commit the regenerated SVGs with the source change. The production build also
regenerates them before running Next.

## Authentication and API access

The normal request path is:

```text
Browser → Next Server Action or Route Handler → Nest API → PostgreSQL
```

Forms use React Hook Form and Zod for client validation. Server Actions validate
again, call the server-only API client, and validate the API response before
changing the session or reporting success. Nest also validates input and checks
authorization on protected operations.

- `lib/api` provides public and authenticated JSON clients. The authenticated
  client reads the session on the server and adds the bearer token.
- `lib/session` stores the access and refresh tokens in separate `HttpOnly`,
  `SameSite=Lax` cookies. Both are `Secure` in production, where the refresh
  cookie uses the `__Host-` prefix. The refresh cookie expires at the absolute
  deadline returned by Nest.
- Registration creates an unverified account. Successful verification creates
  the session; logging in with valid credentials for an unverified account
  returns the user to the verification flow.
- Classic and Google registration trim nicknames and trim and lowercase email
  addresses before validating them. Both apps share these normalization rules.
  Coverage of registration normalization is deferred until requested.
- Registration and code resend display the verification details after Nest
  commits the delivery job. `emailQueued` lets the web acknowledge the request
  while the worker sends the email. The 15-second request deadline also supports
  older API deployments that wait for provider submission. If the API outcome
  is uncertain, registration directs users to sign in and resend keeps the
  current code and waiting period. Coverage of queued and uncertain responses
  is deferred until requested.
- `getCurrentUser()` validates `/auth/me` and memoizes the result within the
  server render. It awaits `io()` before session access so validation runs on an
  actual request, outside build-time and runtime prerenders. With partial
  prefetching, cookies can resolve during a runtime prerender; cookie access alone
  does not defer later clock-dependent work. Authentication failures return `null`;
  connection failures and invalid API responses remain errors rather than being
  treated as guest access.
- Account navigation and section headings render while access is verified.
  Public content such as preferences and the activity empty states can render
  immediately. Place private data behind `AccountAccess` and a local `Suspense`
  boundary. Use the same fallback for that region during renewal. If the browser
  has a refresh cookie but lacks a valid access token, it attempts renewal on the
  requested page. Temporary failures show a retry control. Requests without
  recoverable credentials redirect to login. When Account recovery ends a
  session, the login page asks the user to sign in again.
  If the shared header still shows an authenticated user on login, it requests
  a fresh server render once to update both desktop and mobile links.
- Home renders immediately and attempts session recovery in the background
  when the access token is invalid and a refresh cookie remains. The header
  reflects the recovered user after renewal. Guest-only pages wait for the
  same recovery before displaying content that requires guest access. Pass the
  visible region or its skeleton as `fallback` to `GuestOnly` so the initial wait
  and renewal share the same UI.
  A valid session follows the page's redirect, and an expired session can
  proceed as a guest.
- During client interactions,
  `SessionBoundary` shares one refresh attempt for authentication failures on
  the same page. A Server Action replaces both cookies after a successful
  rotation. `useProtectedRequest` retries the original operation once after
  a confirmed authentication rejection. Use a rejection code before committing
  any changes, and bind mutations to the user who initiated them. Timeouts and
  other uncertain outcomes leave the original result in place.
  An explicitly invalid refresh token clears the cookies. Rotation conflicts
  and service failures preserve the cookies and return actionable feedback.
- Browser calls that write session cookies share a Web Lock across tabs on the
  same origin. This covers refresh, activity, logout, password login, email
  confirmation, Google sign-in, completion of social registration, password
  reset, and password change. A protected mutation releases the lock before
  attempting recovery and reacquires it for the retry. A waiting refresh checks
  the current access cookie and reuses it when Nest confirms it is valid.
  Browsers without Web Locks rely on the API's rotation conflict handling for
  refresh requests.
- Creating or ending a session also updates a separate revision cookie that
  contains a random value. Open tabs use a local storage notification to
  recheck this revision and refresh the current route, including both menus.
  Returning to a tab checks the revision as well. Nest remains responsible
  for authenticating the request, and routine credential rotation does not
  advance the revision.
- Pointer and keyboard interactions in a visible account tab report session
  activity at most once every five minutes while the account stays mounted.
  A successful report can rotate credentials when the access token has at most
  ten minutes left. If early renewal fails, the browser keeps its current
  cookies. If the access token has already expired, the report can use shared
  session recovery and retry once. Opening a tab or rotating credentials alone
  leaves the idle deadline unchanged.
- Logout asks Nest to revoke the session before expiring both cookies. It uses
  the refresh token when present and the access JWT when the refresh cookie is
  missing. If the access JWT is absent or rejected, the browser clears its
  cookies locally. Service failures preserve the cookies and allow retrying.
  Password reset and authenticated password changes invalidate previous
  credentials through the API.

Server-side handlers around request APIs and `fetch` use Next's `unstable_rethrow`
before logging or mapping application errors. This preserves framework control
flow for prerendering, redirects, and missing routes; those signals are not API
outages or expired sessions.

Tests cover replacement and removal of both cookies, a single retry after
confirmed authentication rejection, and header updates on login and logout
across tabs. Browser tests also check the expired-session notice and recovery
from a temporary session lookup failure. Deferred coverage includes matching
skeletons during route loading and session renewal, session reads during
partial prefetching, early renewal on activity, concurrent cookie writes during
refresh or password change, logout during refresh or without a refresh cookie,
and failed renewals that preserve the current cookies.

The recovery request returns a generic confirmation without exposing whether an
account exists. Reset links are validated on submission, are single-use, and
expire. The reset page uses `noindex` and `no-referrer` metadata. After a successful
reset, the web app removes both session cookies and returns to login; it does not
automatically sign the user in.

### Google sign-in and registration

Login and registration share the Google authorization entry point. A Server Action
requests the authorization URL from Nest and saves the signed flow token, expected
state, and locale in an HttpOnly cookie before redirecting to Google. Configure
Google's authorized redirect URI to match `GOOGLE_REDIRECT_URI` in the API; locally
it is `http://localhost:3000/api/auth/google/callback`.

The callback Route Handler checks browser state, saves the authorization response
in a short-lived HttpOnly cookie, and redirects to `/complete-google-auth` with
an ID that identifies that callback. The browser acquires the session lock and
calls a Server Action. The action matches the ID and state to the cookies,
consumes them, and asks Nest to validate the authorization response. It then
updates the session cookies and returns a localized destination. A linked
account receives the normal session or resumes pending email verification.
A new identity receives a separate registration cookie and goes to
`/complete-registration` to choose a username. Nest validates that pending token
before displaying its email context and again when the form is submitted.

Provider email addresses cannot be edited during registration. If the provider
supplies no email, the form collects one and Ludora verifies it. A provider-verified
address permits immediate sign-in after account creation. Matching an existing
account's email never links accounts automatically; the user must use the original
sign-in method. Explicit linking and Discord sign-in are not implemented yet.

Flow and registration tokens stay in HttpOnly cookies and use the API's
expiration. The staged callback expires after two minutes. The continuation
page receives its callback ID and destination information. Production cookies
are Secure and use the `__Host-` prefix. Deletion preserves their Secure and path
attributes. Callback redirects are local, noncached, and suppress referrers.
Errors return to localized login with safe error metadata. Google cancellation,
temporary unavailability, and expired or invalid attempts appear above the
Google button. A separate browser-session cookie stores the attempt state,
locale, and allowed Account destination for retry navigation. It can restore
that context after the authorization cookie expires if the state still matches.
The continuation page uses matching cookies to preserve the origin even if
the completion request is interrupted. A callback with a missing or mismatched
state leaves the active authorization cookie intact.

Updating callback coverage for the staging redirect, matching ID and state,
cookie consumption, interrupted completion, retry navigation after expiry,
and serialization with a concurrent refresh is deferred until requested.
A live Google sign-in remains a separate deployment check.

## Account settings

The account settings page reads the authenticated user on the server. The email
address is displayed without an edit control and is not exposed on the profile.

The API's `hasPassword` capability determines the password action. Accounts with
a password keep the change-password form. Accounts without one, including new
Google accounts, see **Request link** to create their first password. The action
verifies that the session still belongs to the displayed user and requests the
existing recovery flow using the email from that session; the browser cannot
choose the recipient.
The request does not change credentials or end the session. Its acknowledgement
does not guarantee email delivery, and existing cooldowns and rate limits apply.

The email link uses the existing reset page, which also accepts signed-in users.
Its `mode` query parameter selects creation or reset wording for the button,
pending state, error title, and success feedback. This is presentation context
only: submitting the password still requires a valid, unexpired, single-use token
and does not send the mode to the API. Missing or unknown modes preserve the reset
wording, including previously sent links that contain only a token.
Successful submission establishes the password, invalidates previous JWTs through
the API, clears this browser's session, and returns to login. Google sign-in remains
available, and subsequent account visits offer **Change password**.

Changing a password requires the current password, a different new password, and
confirmation. Client and Server Action validation use the shared password minimum.
The action sends `currentPassword`, `password`, and `expectedUserId` to
`POST /auth/change-password`. Nest compares the expected user with the verified
JWT in that request, so the action can skip a separate account lookup. After
validating the returned user ID, Next replaces its HttpOnly session cookies. Deploy
the matching API before this web version.

An incorrect current password is a field error and keeps the form and session
available. Authentication failures use the shared session boundary; other failures
use the error toast, including the server's retry period. Success clears and closes
the editor, refreshes server content, and leaves this browser signed in. Previous
JWTs and pending password-reset links are invalidated by the API. Unsaved edits
use the shared navigation confirmation and are cleared when the page is hidden.

Focused tests cover both password actions, binding creation requests to the session
user and email, existing session/error handling, and creation/reset labels and
success feedback. Current-user fixtures include `hasPassword`; legacy and unknown
link modes retain reset wording. No real email is sent by these unit/component tests.
Coverage of the updated change-password request and rejection after an account
switch is deferred until requested.

## Profile persistence

The profile page reads Nest's authenticated `GET /profile` directly from the
Next server after account access is verified. The existing `Suspense` boundary
keeps the heading and account navigation visible during the read. The browser
uses the server result on mount and calls `GET /api/profile` only for a retry.
That handler still returns a private, noncached response and uses the usual
session recovery for expired credentials.

Keep one `useProfile` instance per profile view. The editor receives the shared
save callback; it does not fetch another copy of the profile. `useRequestScope`
invalidates obsolete responses when the view is hidden or an editor is reopened.

Editing becomes available after a successful server read. The save action
validates the form and sends `expectedUserId` to Nest with `PUT /profile`. Nest
authorizes the JWT and compares its user ID with the one supplied by the editor
before writing. This check happens in a single API request. Deploy the matching
API version before this web version.

Only a successful server response updates the visible profile after a save.
The saved preferences are published to open profile tabs through a local storage
entry scoped by user ID. The initial render uses the server snapshot even when an
older local entry exists. A failed save leaves the entered values in the editor.
A failed storage write leaves the saved profile visible in the current tab. A
successful save also refreshes the server tree so the header displays the saved
avatar.

To check persistence manually, save a profile, delete only its
`ludora:profile:<user-id>` local storage entry, and reload. After the server read,
the same avatar and biography must appear. Browser storage is a convenience, not
the source of truth.

Profile coverage checks server-rendered data during hydration, absence of an
initial browser read, explicit retry, and synchronization after a save.
Save-action coverage for the request payload and API coverage for rejection after
an account switch are deferred until requested.

## Locales, themes, and navigation

Routing supports `en` and `es`, with English as the default. Use the navigation
helpers in `i18n/navigation` to preserve the locale. The language preference uses
the next-intl cookie; the theme preference uses next-themes browser persistence
under `ludora:theme`. Their controls belong to the preferences feature, which
also shows the match sound and turn notification switches. Browser storage keys
share the `ludora:` prefix.

`app/global-not-found.tsx` renders the shared English 404 for unmatched URLs.
An `afterFiles` rewrite prefixes missing root-level paths containing a dot
with the default locale for routing. This prevents `[locale]` from treating
the filename as a locale and leaves the requested URL unchanged.

Keep matching translation keys in `messages/en.json` and `messages/es.json`,
sorted alphabetically at every level. Group related labels under meaningful
objects and keep feature-specific errors with their feature. Code, comments,
documentation, and email templates use English; Spanish website copy belongs in
`es.json`.

`ContentDialog` in `components/overlays` provides a reusable modal shell without
form or navigation logic. `GuardedContentDialog` adds navigation-guard
confirmation when closing an editor. Wrap cancel buttons in
`ContentDialogClose` so they follow the same guarded close path as Escape,
the close icon, and outside clicks. Forms register dirty state with
`useUnsavedChanges`; successful saves can close the controlled dialog directly.

`NavigationGuardProvider` and `useUnsavedChanges` share the confirmation dialog
for unsaved edits, including attempts to close profile and password dialogs.
Navigation links use the locale-aware `Link` directly; the modal dialogs prevent
interaction with the underlying page while editing. Browser Back/Forward
confirmation uses Navigation API when supported and when the event is cancelable. Reloading or
closing a dirty editor uses the browser's native `beforeunload` warning; the
listener is removed when no unsaved changes remain. Browser restrictions mean
these warnings cannot guarantee delivery in every browser or mobile lifecycle.

Cache Components is enabled. Next can preserve a hidden page instead of
unmounting it, so transient editors, subscriptions, and pending requests must
handle Activity hide/show cleanup. In browser tests, use visibility-aware role
queries so a preserved hidden page does not satisfy an assertion by accident.

## Testing

### Unit and component tests

Vitest runs `src/**/*.test.{ts,tsx}` in jsdom with React Testing Library.
`test/setup.ts` supplies browser API stubs and mocks the `server-only` marker;
Next still enforces the actual server/client boundary in the application build.

Run a targeted suite with a path relative to `apps/web`:

```bash
pnpm --filter web test src/components/navigation/navigation-guard-provider.test.tsx
```

If a dependency upgrade leaves stale imports in Vitest's module cache, clear
it with `pnpm --filter web exec vitest --clearCache`.

Coverage reports are written to `apps/web/coverage`, including
`coverage/index.html`. Real navigation, layout, and browser lifecycle behavior
are covered by Playwright rather than jsdom alone.

### Browser tests

Browser navigation coverage includes the shared English 404 for unknown
localized routes and missing root-level files.

An invitation link lets users join with their account or as a guest. The lobby
shows a localized name such as `Guest #1`, assigned automatically by the API.
Reloading keeps the same alias while the guest is a member of the room.
Sign-in and registration preserve the invitation as a validated return
destination. Guest access uses an HTTP-only browser session cookie, which
allows a guest to reload a room with the same membership.

The lobby loads an initial roster on the server. While the lobby is visible,
the browser fetches the roster every eight seconds and updates the list in
place. Polling pauses in a hidden tab and resumes when the tab becomes visible.
The roster endpoint checks room membership on each request. Responses that match
the current room, including the match revision, keep the current state, so an
unchanged poll does not re-render the page.

During a match the browser also opens the API's event stream. The
`connectRoomEvents` Server Action asks the API for a ticket and returns the
stream URL, built from `API_URL`, so the browser needs no extra configuration.
Each `match.updated` event, and each (re)connection, triggers an immediate room
read; updates that arrive during a read queue a single extra read. While the
stream is connected, polling slows to every 30 seconds as a safety net; when it
drops, the room is read at once and polling returns to every two seconds. A
refused stream, such as one with an expired ticket, requests a new URL with
backoff. The API pings at least every 25 seconds; a stream silent for a minute,
as when the network drops without closing the connection, counts as dropped
and reconnects. In a hidden tab, polling stays paused but the reads the stream
requests continue, so a player in another tab learns that their turn started.
Automated coverage of the stream client is deferred until requested.

The lobby sends a presence heartbeat every 30 seconds and when the tab becomes
visible. Presence is separate from roster polling and continues in a hidden tab
while its browser allows timers and network requests. A player appears offline
after two minutes without a signal. If others remain connected, the seat is
released after five minutes. With idle expiration enabled, a room with
everyone disconnected closes after 30 minutes. Local development disables
idle expiration by default.

The Games page shows active memberships under **In progress**. Account
memberships are loaded from the API. The browser stores recent guest room
references in an HTTP-only cookie, and the API validates each reference
before showing it. Known closed rooms show the closure reason to authorized
viewers, and finished matches reopen on their final board.

Registered members and guests can leave from the lobby. The host can hand
over control to another connected member with an account and remain in the
room. When the host leaves or their seat expires, the longest-standing
connected member with an account takes over. The room closes if nobody
qualifies.

The host can remove a player to free their seat and block the same account
or guest session from rejoining. Regenerating the invitation invalidates the
previous link and keeps existing players in the room. When the API confirms an
invalid invitation, the page replaces the join choices with instructions to ask
the host for a new link and keeps the link back to Games.

The game catalog introduces Defend The Attack for three to six players. The
host can choose a game from the lobby, where compatible options appear first
and unavailable options explain their player requirements. Other members see
the selected game on the next roster refresh. Connected guests count toward
the player limit.

The host can start the selected game once enough players are connected. The
host navigates immediately and other members follow on their next roster
refresh. The match page displays the Defend The Attack board and keeps the
existing room membership active. Players can zoom with the board controls, pan
by dragging or scrolling, and fit the full map to their viewport. The map
also highlights the territories and sea routes connected to the selected
territory. Select with a mouse, touch, Enter, or Space. Press Escape, select
the same territory again, or click the map background to clear the selection.
The map artwork is based on public-domain Natural Earth data. New players
cannot join while a match is active.

The opening table shows each player their own seat below the board. Each
player chooses one of six colors, with each color reserved by its first
claimant. When everyone has a color, each player sees their own secret mission
before rolling. They can dismiss it and reopen it from **My mission** at the
lower left of the board. Players roll from their seats and see the other rolls
as the match state refreshes.
Only players tied for the highest roll roll again. Once the opening is decided,
the board shows the first player and a troop marker in each territory, in its
owner's color. Reloading restores the state of the opening and the board.

During initial placement, selecting an owned territory adds one reinforcement.
Right-click or use Shift with Enter or Space to remove a draft reinforcement
from that territory, or use **Undo** to remove the most recent one. Confirming
commits the distribution for everyone and advances the turn after all assigned
armies are placed.

Each player's first combat turn starts in the attack phase. From the second
round onward, players receive half the territories they currently own in
reinforcements, rounded down with a minimum of three. They use the same
placement controls and can spend those armies in any owned territory. A fully
owned continent grants extra armies at the start of the turn. Each bonus must
be placed within its continent. The board shows the remaining armies by source.
Confirming all reinforcements starts the attack phase for that player.

Players attack from an owned territory with at least
two armies by selecting a neighboring enemy territory. The confirmation dialog
shows the dice counts. After confirmation, both rows of dice roll over the board.
The final dice, losses, territory markers, and seat totals appear together when
the dice settle. During reinforcement placement, every seat sees the assigned
total and its breakdown.
Players can review the latest result from **Last attack**. Opening dice use
the same animation at each player's seat.

**My cards** opens the player's private hand and shows how many cards remain
in the draw pile. Territory cards use the same outlines as the board, with
fixed circles, squares, or triangles. A turn with at least one conquest earns
one card when the player ends it and the pile has cards left. Eliminating a
player takes all of their cards. Received cards open in a dialog, after any
attack dice settle, that names the eliminated player, and remain available in
**My cards**.

During turn reinforcements, select three cards in **My cards** to preview an
optional exchange. The preview separates armies to place anywhere you own from
two armies placed automatically in each exchanged territory you already own.
After confirmation the board shows the automatic additions and lists the
remaining exchange armies in the reinforcement breakdown. **Exchanges**, next
to **My cards**, shows the reward schedule and how many exchanges you completed.
Each seat shows its completed exchange count.

**Move armies** starts the movement phase for the rest of the turn.
The action asks for confirmation when the player has conquered no territory.
Selecting an origin highlights all destinations reachable through territory
the player owns. Selecting a destination moves one army in the draft and
displays the route. **Undo** reverses the latest move.
**End turn**, at the bottom right of the board, asks for confirmation in the
movement phase if the draft contains no effective movement. It commits the
draft and hands play to the next player who owns territory. The board announces
a mission victory, or a victory by conquering the whole map, after any winning
attack dice settle. A result dialog then
lets each player return to the final board or exit to the games catalog. The
left side of the board lists the continent bonuses in descending order.
After the dice settle, losing the last territory announces the elimination
and marks the seat. The eliminated player can keep watching or exit to Games.
An attack that also decides the winner shows the final result dialog.

**Territory view** provides searchable territory details, a continent filter,
and keyboard-operable controls for reinforcements, attacks, and movement.
It shares the same turn controls and rules as the map. Board and turn updates
arrive through the room's event stream, with polling as a fallback. Automated coverage of combat,
start-of-turn reinforcement, continent bonuses, card draws and exchanges, movement, and
mission victory is deferred until requested, along with full screen-reader
coverage of the territory view.

The catalog also offers Thousand (*Mil* in Spanish), a card game for two to five players. Its match
page starts with each player drawing a card from their seat. The highest card
plays first and tied players draw again. Players who watch the draw end see
everyone's card for two seconds, with the winner's highlighted, and then the
deal: card backs fly from the stock to every seat while hands and counters fill
up, unless the system asks for reduced motion. The viewer's seat, hand, turn
buttons, and the game title stay docked at the bottom of the screen while the
table scrolls. Other players appear above with their hands seen from behind and
a card count. The stock and the discard pile show their counts as badges and
become the draw buttons on the viewer's turn; the discard pile shows only its
top card. Cards in laid-down groups and lay-down slots are smaller and show the
rank in the corner with one large suit in the middle. Each player sees only their own hand: single cards
first, then pairs, then trios or more, each from lowest to highest. Red aces and
jokers are wildcards and always sit at the right end, separated from the rest
and from each other. On their turn, players draw from the stock or take the
whole discard pile. The cards they just drew are marked **New** during that
turn. Players select cards in their hand to play them. Before their first
lay-down, a **Lay down** panel beside the piles shows three trio slots:
pressing a slot's empty place moves the selected cards there, and each slot says
what it is missing. **Lay down** sends all three once the second lap has
started. Afterwards
the viewer's groups take that place, and players can lay down a selected group
or use **Add here** on any group on the table that the selection fits. A turn
ends by discarding one selected card. The match announces the winner when
someone runs out of cards. The table refreshes through the same event stream and
polling fallback as the board game. Automated Thousand coverage is deferred until requested.

Card games share their table pieces through `features/games/cards`: card backs,
piles, hidden hands, pressable cards, card selection, and the deal animation,
which work with any deck. Games mark where cards leave from with
`data-card-deal-source` and each seat with `data-card-deal-target`.
`features/games/cards/english` adds the English card face, spoken card names
from the `Cards.english` messages, card order, and the card schema. A game
folder such as `thousand` keeps only its own rules and screens. Match screens
also share `PlayerChip` and `MatchStatus` from `features/games/components/match`.

### Match sound and turn alerts

`features/games/audio` plays game sounds with the Web Audio API. Browsers only
start audio after a user gesture, so match screens call `useAudioUnlock`, which
enables audio with the first click or key press and resumes it when the tab
returns. Sound is on by default at 60% volume. Muting and volume are stored per
browser under `ludora:sound-muted` and `ludora:sound-volume`, also for guests,
and sync across tabs; keeping them apart lets unmuting restore the chosen level.
`SoundSettings` groups the sound switch and the volume slider: the match
controls open it from `SoundControl`, whose icon reflects the level, and
Preferences shows it in the sound row. Volume changes apply at once, also to
sounds in progress. Turning sound on or releasing the slider plays the turn
chime as a level check, and muting stops any sound in progress. Clips are listed in `GAME_SOUND` and served from `public/sounds`; the
current files are generated placeholders that recordings will replace under the
same names.

A game declares its sounds as cues in a plain module, such as Defend The
Attack's `match-sound-cues.ts`. Each cue pairs a sound with a key derived from
what the screen shows, and `useSoundCues` plays a cue whenever its key changes
to a new non-null value. Keys present on mount only set the starting point, so
opening or reloading a match replays nothing. Cues follow the screen rather than
the raw state, so they wait for the attack dice like the dialogs do. While the
page is hidden only cues marked `playsInBackground`, such as the turn start,
play. Defend The Attack plays:

- the turn chime when each of the viewer's turns starts;
- dice rolling when an attack's dice start to roll and with each opening roll,
  alternating three recordings;
- dice settling when the attack result appears, with a token sound when the
  attack conquered the territory;
- a card sound when the received cards dialog opens and an exchange sound when
  any player exchanges cards;
- a victory or match-over sound when the final or elimination dialog opens.

When the system asks for reduced motion, dice do not animate, so only the
settling sound plays.

`features/games/alerts` calls the player back when their turn starts while the
page is hidden. `useTurnAlert` prefixes the tab title until the player returns
or the turn ends and, when turn notifications are on, shows a system
notification that focuses the match when clicked and closes when the turn
ends. Turn notifications are off until the player enables them in Preferences,
which asks for the browser permission; the switch explains when the browser
blocks or lacks notifications. Android browsers only show notifications from a
service worker and iOS only for installed web apps, so there the sound and the
title remain. Notifying a player whose browser is closed would need Web Push,
which is out of scope. Automated coverage of sound cues and turn alerts is
deferred until requested.

Deferred room coverage includes creation, copying invitations, joining through
sign-in or as a guest, retrying from the inline full-room notice after a seat
opens, invalid-link recovery, reloading as a member, updating the visible
roster from a second browser, leaving, transferring ownership,
removing members, regenerating invitations, allocating distinct guest aliases,
tracking presence through disconnects and room expiration, and following the
host's game selection and match start across browsers. Automated coverage of
board zoom, panning, territory selection, the private mission notice, the
multiplayer opening, and editing and confirming initial reinforcement drafts is
deferred until requested.

Authentication and profile scenarios use the real Nest API, local PostgreSQL,
and Mailpit. Complete the root setup and apply the existing migrations first.
Start Docker Desktop, then run from the monorepo root:

```bash
docker compose up -d
pnpm --filter web exec playwright install chromium
pnpm --filter web test:e2e
```

Playwright configures the test API to send mail to Mailpit and puts the browser
test origin in password reset links. The test API uses a local database.

Useful focused commands:

```bash
pnpm --filter web test:e2e e2e/email-verification.spec.ts --project=guest
pnpm --filter web test:e2e e2e/password-recovery.spec.ts --project=guest
pnpm --filter web test:e2e e2e/profile.spec.ts --project=signed-in
pnpm --filter web test:e2e e2e/user-settings.spec.ts --project=signed-in
```

Playwright runs one worker. Each run starts a dedicated Nest process, an isolated
web server, and a test-only API proxy. Each scenario uses its own simulated
client IP with the real rate limiter, so earlier scenarios cannot exhaust its
request allowance.

| Service               | Address                 |
| --------------------- | ----------------------- |
| Nest test API         | `http://localhost:3101` |
| Browser test web app  | `http://localhost:3100` |
| Test API proxy        | `http://127.0.0.1:3102` |
| Mailpit inbox and API | `http://localhost:8025` |

The test web app uses `.next-e2e`, separate from the normal `.next` build. The
proxy allows tests to simulate API failures and delays without changing
application code. `LUDORA_E2E` is set by Playwright for the output directory;
`PLAYWRIGHT_CHANNEL` can select an installed browser channel.

Fixtures create unique `e2e-<uuid>@example.test` accounts. Cleanup removes only
those accounts and their captured messages; it does not clear the database or
the Mailpit inbox. The account fixture requires a local PostgreSQL connection
and a valid temporary recipient.

The resend test observes the real server cooldown, which takes about one minute.
It reads the code from Mailpit and checks that the `HttpOnly` cookie appears only
after verification. Password recovery tests cover reset-token reuse, expiry,
session revocation, and the password-change notice. Profile tests check server
persistence after clearing browser cache, cross-tab updates, navigation, and
cancelled edits.
Account settings tests cover the read-only email, dirty-editor cancellation,
current-password rejection, session renewal, and invalidation of old JWTs. The
password-change scenario restores only its temporary test account afterward.

The signed-in fixture reuses a verified temporary account and creates a fresh
session per test. It installs both credential cookies using the deadlines
returned by the API, so a rotation or revocation cannot affect a later test.

Open the report after a run:

```bash
pnpm --filter web exec playwright show-report playwright-report
```

The HTML report is in `apps/web/playwright-report`; failure artifacts are in
`apps/web/test-results`. Sensitive authentication, verification, and password
recovery suites disable traces and screenshots. Treat other browser artifacts
as potentially containing account data and keep them out of Git.

## Production

The web app runs at [ludora.cl](https://ludora.cl) on Vercel with `apps/web` as
its project root. Configure `API_URL` with the Render API's HTTPS origin and
match `INTERNAL_API_SECRET` with the API configuration. Set both server-only
variables in the Vercel environment for each deployment. See the
[API deployment notes](../api/README.md#deployment-notes) for backend setup.

The Next server logs a JSON `dependency` event for calls to Nest. Look for
`dependency: "nest"`, the HTTP `method` and `route`, the `statusCode` when a
response arrived, and `durationMs` through reading the response body. Network
and JSON parsing failures include a local `errorCode`. Search for `requestId`
in the Render logs to correlate an uncached call. Cacheable requests omit the
generated header and the corresponding log field to preserve the fetch cache key.
The event omits query strings, bodies, and credentials.

Before releasing, run the build and checks against the deployed HTTPS setup,
including registration email delivery, session cookies, protected redirects,
profile persistence, and recovery links that point to the deployed web origin.
