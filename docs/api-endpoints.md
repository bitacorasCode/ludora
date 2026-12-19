# API endpoints

There is no global prefix and bodies are JSON. Every route requires the
internal request secret except `GET /health` and `GET /events` (see
[auth.md](auth.md#trusted-callers-and-rate-limits)). **JWT** marks routes that
also need `Authorization: Bearer <access-token>`. DTOs reject unexpected fields;
shared request contracts live in `packages/contracts`.

## Health and events

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/health` | Checks PostgreSQL with `SELECT 1`; the result is reused for 5 seconds. |
| `GET` | `/events?ticket=` | Event stream for the ticket's room. See [realtime.md](realtime.md). |

## Authentication

| Method | Path | Behavior |
| --- | --- | --- |
| `POST` | `/auth/register` | Creates an unverified account and returns verification metadata (`201`). |
| `POST` | `/auth/verify-email` | Confirms the code and returns a session. |
| `POST` | `/auth/resend-verification` | Renews the code when allowed. |
| `POST` | `/auth/login` | Returns a session or the pending-verification step. |
| `POST` | `/auth/refresh` | Rotates the refresh token and returns new credentials and deadlines. |
| `POST` | `/auth/activity` | **JWT.** Records session activity when eligible. |
| `POST` | `/auth/logout` | Revokes the session of a refresh token. |
| `POST` | `/auth/logout/current` | **JWT.** Revokes the session of the access token. |
| `POST` | `/auth/google/start` | Returns the Google authorization URL and a signed flow token. |
| `POST` | `/auth/google/callback` | Resolves the Google response into a session or a pending registration. |
| `POST` | `/auth/oauth/registration-context` | Validates a registration token and returns its email context. |
| `POST` | `/auth/oauth/register` | Creates the account from a registration token (`201`). |
| `POST` | `/auth/forgot-password` | Queues a recovery email without revealing whether the account exists (`202`). |
| `POST` | `/auth/reset-password` | Consumes a recovery link and sets the password. |
| `POST` | `/auth/change-password` | **JWT.** Changes the password and returns replacement credentials. |
| `GET` | `/auth/me` | **JWT.** Returns the user, `avatarPresetId`, and `hasPassword`. |

## Profile

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/profile` | **JWT.** Returns the avatar preset and biography. |
| `PUT` | `/profile` | **JWT.** Saves them when `expectedUserId` matches the JWT. |

## Rooms

Routes marked **+ guest** also have a `/guest` variant that identifies the
member with `guestCredential` instead of a JWT. Member routes take the caller's
`memberId` in the body.

| Method | Path | Behavior |
| --- | --- | --- |
| `POST` | `/rooms` | **JWT.** Creates a room and returns `id`, `capacity`, and `inviteCode` (`201`). |
| `GET` | `/rooms/:roomId` | **JWT.** Returns the roster, capacity, selected game, and `match`. Only the host of an open lobby sees the invitation code. Accepts `?matchId=`. |
| `POST` | `/rooms/:roomId/guest-access` | The same read for a guest. |
| `POST` | `/rooms/join` | **JWT + guest.** Joins with an `inviteCode`. The JWT route accepts an optional `guestCredential` to claim the corresponding guest seat in the lobby. |
| `GET` | `/rooms/active/memberships` | **JWT.** Lists the member's active rooms and matches. |
| `POST` | `/rooms/active/memberships/guest` | Checks up to twelve guest room references. |
| `POST` | `/rooms/:roomId/leave` | **JWT + guest.** Leaves the room. |
| `POST` | `/rooms/:roomId/presence` | **JWT + guest.** Records a heartbeat while the event stream is down. |
| `POST` | `/rooms/:roomId/events/ticket` | **JWT + guest.** Issues a one-hour event stream ticket. |
| `POST` | `/rooms/:roomId/host` | **JWT.** Host transfers ownership to `targetMemberId`. |
| `POST` | `/rooms/:roomId/kick` | **JWT.** Host removes and bans `targetMemberId`. |
| `POST` | `/rooms/:roomId/invite/rotate` | **JWT.** Host replaces the invitation link. |
| `POST` | `/rooms/:roomId/game` | **JWT.** Host selects a compatible `gameId`. |
| `POST` | `/rooms/:roomId/match/start` | **JWT.** Host starts the selected game and receives `matchId`. |

Closed rooms answer `410 Gone` with a specific error code; moves on a finished
match also answer `410`.

## Game moves

Each game's moves live under `/rooms/:roomId/match/<gameId>/`, all **+ guest**.
They take `matchId`, and turn moves also take `expectedRevision`. Each returns
the viewer's updated view of the match. Paths are declared once per game in its
contract (`<GAME>_MOVE_PATH`).

### `defend-the-attack`

| Path | Move |
| --- | --- |
| `color` | Reserve a `color`. |
| `roll` | Roll the opening die for `round`. |
| `placement` | Confirm initial or turn reinforcements (`placements`). |
| `cards/exchange` | Exchange three `cardIds` during turn reinforcements. |
| `attack` | Attack from `fromTerritoryId` to `toTerritoryId`. |
| `turn/movement` | Start the movement step. |
| `turn/end` | Apply the ordered army `moves` and end the turn. |

### `thousand`

| Path | Move |
| --- | --- |
| `first-player` | Draw a card to decide who plays first, for `round`. |
| `draw` | Take the top of the stock or the whole discard pile (`source`). |
| `discard` | Discard `cardId` and pass the turn. |
| `meld/initial` | Lay down the first three trios (`groups`). |
| `meld/group` | Lay down a new group from `cardIds`. |
| `meld/add` | Add `cardIds` to the table group `meldId`. |
