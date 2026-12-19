# Rooms

Private rooms gather players before and during a match. Room routes are listed
in [api-endpoints.md](api-endpoints.md#rooms).

## Joining

- A host creates a room and shares its invitation link. Players join with
  their account or as guests; sign-in and registration keep the invitation as
  a validated return destination.
- Guests get the first free alias number in the room, shown as `Guest #1` and
  so on. A unique index enforces the allocation, and registration reserves the
  alias format. Guest access uses an HTTP-only browser session cookie, so a
  guest can reload and keep their membership. The API stores a room-specific
  hash of each guest credential.
- Joining locks the room row while checking membership and capacity. Existing
  members can rejoin a full room. Connected guests count toward the capacity.
- When a guest signs in and joins again through the invitation, their seat in
  the open lobby becomes an account seat and keeps its place in the join order.
  If the account already has a seat, it keeps that seat and releases the guest
  seat. This also works in a full lobby and respects room bans.
- When the API confirms an invalid invitation, the page explains how to ask the
  host for a new link.

## Host controls

- **Transfer ownership** to another connected member with an account.
- **Remove a player**, which frees the seat and stores a room-scoped ban for
  the account or guest credential. Joining checks the ban even after the
  invitation changes; it is deleted with the room.
- **Regenerate the invitation**, which invalidates the previous link and keeps
  current players.
- **Choose a game**. Compatible games appear first and unavailable ones explain
  their player limits, which come from `@ludora/contracts/games`. The selection
  stays if players disconnect.
- **Start the match** once enough players are connected. Every member moves to
  the board at once through the [event stream](realtime.md).

When the host leaves or their seat expires, the longest-standing connected
member with an account takes over. If nobody qualifies, the room closes and
its invitation stops working. Former members can still read why it closed
during a seven-day retention window.

## Presence and expiration

Presence signals, the event stream's pings or the fallback heartbeat, update the
member and room timestamps under the room lock.

| Rule | Value |
| --- | --- |
| Member shown offline | 2 minutes without a signal |
| Seat released while others are connected | 5 minutes without a signal |
| Room closed when everyone is disconnected | 30 minutes after the last activity |
| Closed rooms deleted | 7 days later |

Nest closes expired rooms once a minute, and reads and joins apply the
deadline between sweeps. Idle expiration is off by default when
`NODE_ENV="development"`; set `ROOM_IDLE_EXPIRATION_ENABLED="true"` to exercise
it locally, and leave it unset or `"true"` in production.

## Matches

Starting a match stores one active match ID under the room lock. While it is
set, nobody new can join and lobby changes are blocked; current members can
reconnect and their presence keeps their seats.

- Each `room_matches` row records its `game_id`, and its `state` column holds
  the complete game state, including hidden hands and missions. Room reads
  return `match: { gameId, state, ... }` with only the viewer's view of the
  state.
- Moves go through `MatchStateService.applyMove`, which locks the room,
  rejects finished matches with `410 Gone`, stores the new state, records the
  finish, and notifies the event stream.
- Finished matches stay readable so players can review the final board.

## Games page

**In progress** on the Games page lists active memberships. Accounts load them
from the API; guests keep recent room references in an HTTP-only cookie, and
the API checks up to twelve of them against the guest credential. Known closed
rooms show the closure reason, and finished matches reopen on their final
board.
