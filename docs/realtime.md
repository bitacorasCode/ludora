# Real-time updates, sound, and turn alerts

How a room learns about changes, and how a match calls the player back.

## Polling and the event stream

A room page loads the room on the server, then opens a Server-Sent Events
stream on the API, both in the lobby and during a match. Each notice triggers a
room read; responses identical to the current room, including the match
revision, keep the current state so the page does not re-render.

```text
room change or move → RoomEventsPublisher → pg_notify('room_events') → RoomEventsListener
     → GET /events (EventSource) → room read → each player renders their own view
```

| Event | Sent when |
| --- | --- |
| `room.updated` | Members, host, invitation, selected game, or match start change, or a disconnected member returns. Carries no data. |
| `match.updated` | A move is accepted. Carries `{ matchId, revision }`. |

- Every accepted move, and every change to the room itself (members, host,
  invitation, selected game, match start), notifies through
  `RoomEventsPublisher` inside its transaction, so the notice only leaves when
  the change commits. Notices name what changed (IDs and revision), never state
  or hidden information.
- `RoomEventsListener` keeps one dedicated `pg` connection with `LISTEN`,
  because pooled connections would drop the subscription. It reconnects with
  backoff; notices sent while it is down are lost and clients catch up from
  the match revision. `LISTEN` needs a direct connection, not a
  transaction-mode pooler.
- `GET /events` is the only route browsers call directly. CORS allows it only
  for `WEB_ORIGIN`.

### Tickets

`EventSource` cannot send headers, so the stream is authorized with a ticket in
the URL. The `connectRoomEvents` Server Action asks the API for one through the
internal ticket routes, after the API checks the membership, and returns the
stream URL built from `API_URL`.

The ticket is a JWT with its own audience (`ludora-events`). It carries
`roomId`, `memberId`, and `isGuest`. It lasts one hour, so the browser can
reconnect with the same URL. A refused stream, for example with an expired
ticket, makes the client request a new URL with backoff.

### Stream lifetime

- The API pings every 25 seconds (`EVENT_PING_INTERVAL_MS`) and rechecks the
  membership on each ping, closing the stream once the member leaves or is
  removed, or once an account claims the guest seat.
- A member can hold five subscribed streams per API instance, enough for
  several tabs. The limit returns `429` before opening another stream. Closing
  a stream releases its slot, and interrupted setup before subscription takes
  no slot.
- Shutting down the API completes every stream, so the HTTP server can stop
  and clients reconnect to the next instance.
- A connection lost without being closed fires no error for minutes, so the
  client treats a minute of silence as a drop and reconnects. When the browser
  comes back online, it reconnects at once instead.

### Client behavior

`useRoomEvents` requests a room read on each event and after each
(re)connection, when updates may have been missed. All reads in
`useRoomRoster` share one scheduler. Updates that arrive during a read or a
`429` wait queue a single extra read. The scheduler respects
`retryAfterSeconds` for event-driven, periodic, and visibility-triggered
reads. While the stream is connected, polling runs every 30 seconds as a
safety net. When it drops, the room is refreshed as soon as allowed and
polling returns to every 8 seconds in the lobby and every 2 seconds during a
match.

Because the lobby reads on each notice, a started match takes every member to
the board at once, and a removed player leaves the room as soon as the host
removes them.

A hidden tab stops periodic polling and keeps requested reads pending,
including retries after a `429`, so a player in another tab learns that
their turn started.

## Presence

An open stream keeps its player connected: the API records the member's
presence when the stream opens and on every ping, which also rechecks the
membership. A hidden tab keeps its stream, so the player stays connected.

While the stream is down, for example when a network blocks it, the page falls
back to a presence heartbeat every 30 seconds and when the tab becomes visible,
just as polling covers the missed updates. Room rules for presence live in
[rooms.md](rooms.md#presence-and-expiration).

## Match sound

`features/games/audio` plays game sounds with the Web Audio API.

- Browsers only start audio after a user gesture, so match screens call
  `useAudioUnlock`. It enables audio with the first click or key press and
  resumes it when the tab returns, as iOS suspends it.
- Sound is on by default at 60% volume. Muting (`ludora:sound-muted`) and the
  volume (`ludora:sound-volume`) are stored per browser, also for guests, and
  sync across tabs. They are kept apart so unmuting restores the chosen level.
- `SoundSettings` groups the sound switch and the volume slider. The match
  opens it from `SoundControl`, and Preferences shows it in the sound row.
  Turning sound on or releasing the slider plays the turn chime as a level
  check; muting stops any sound in progress.
- Clips are listed in `GAME_SOUND` and served from `public/sounds`. The current
  files are generated placeholders that recordings will replace under the same
  names.

### Sound cues

A game declares its sounds as cues in a plain module, such as Defend The
Attack's `match-sound-cues.ts`. Each cue pairs a sound with a key derived from
what the screen shows, and `useSoundCues` plays it whenever the key changes to
a new non-null value. Keys present on mount only set the starting point, so
opening or reloading a match replays nothing. Because cues follow the screen
rather than the raw state, they wait for the attack dice like the dialogs do.

While the page is hidden, only cues marked `playsInBackground` play, such as
the turn start.

## Turn alerts

`features/games/alerts` calls the player back when their turn starts while the
page is hidden:

- `useTurnAlert` prefixes the tab title until the player returns or the turn
  ends.
- With turn notifications on, it also shows a system notification that focuses
  the match when clicked and closes when the turn ends.

Turn notifications are off until the player enables them in Preferences, which
asks for the browser permission (`ludora:turn-notifications` stores the
choice). The switch explains when the browser blocks or lacks notifications.
Android browsers only show notifications from a service worker and iOS only
for installed web apps; there, the sound and the title remain. Alerting a
player whose browser is closed would need Web Push.
