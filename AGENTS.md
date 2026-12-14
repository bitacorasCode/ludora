# Project language

- Use English for source code, comments, email templates, documentation, and
  other nonlocalized project text.
- Keep Spanish website translations in `apps/web/src/messages/es.json`.
  Tests that exercise Spanish translations must retain the corresponding
  localized input and expectations.

# Pre-release data

- Treat existing records as development data until the user confirms the
  first public release. Skip compatibility paths for hypothetical legacy
  records. The user will handle the database reset before launch.

# Code quality

- Prioritize readability, maintainability, good practices, reuse, and
  simplicity. Choose the simplest design that stays clear, and skip
  abstractions that no current code needs.
- Reuse existing components, hooks, contracts, and modules. Extract shared
  code when its callers need the same behavior and should evolve together.
- Derive state that follows from existing data with pure functions instead of
  storing it. Replace scattered flag combinations with one derived value, such
  as a stage that a `switch` can cover exhaustively. Use `useState` or
  `useReducer` only for state that local events change.
- Keep business rules in plain modules and React coordination in hooks.
  Let screen components compose their regions, and introduce a screen hook
  when coordination makes that composition hard to follow.
- Pass grouped objects (stage, pending state, moves) instead of many loose
  flags, and expose actions as intents that already know their inputs and
  cleanup, such as `discardSelected()`.
- Keep refactors focused and preserve existing behavior unless the task calls
  for a change.
- Comment only complex blocks or lines that names and code cannot explain:
  business rules, invariants, the meaning of special values such as `null`,
  the reason for a decision, or a workaround. Do not restate names, types,
  props, or what the code already says, and keep comments to one short
  sentence when possible.

# Code organization

- Keep feature UI in `apps/web/src/features/<feature>/components`, even when
  a single route uses it. Keep data access in the owning feature.
- Group related files in subdirectories named for their workflow or screen
  when a feature directory grows. Keep the hierarchy shallow and colocate
  files that change together.
- Keep `app` focused on route entry points, metadata, and page composition.
  Colocate adapters in `app` when they coordinate route access, navigation, or
  layouts.
- Use one component per file for pages and feature components. Small, tightly
  coupled helper components may share a file within shared UI primitives.
- Give each feature component one presentation responsibility. When it renders
  distinct views with their own controls, give each view its own component
  and keep the parent focused on choosing and composing them.
- Put client workflows that coordinate requests, session recovery, submission
  state, validation, or navigation in feature hooks when they would make the
  component hard to read. Keep simple display state and event handlers local
  when they are easier to follow beside their JSX.
- Build UI from the shared components in `apps/web/src/components` (`ui`,
  `buttons`, `typography`, `feedback`, and so on) and the theme tokens in
  `apps/web/src/app/globals.css` before composing new Tailwind elements. Use
  `ActionButton` for buttons that start a request. When a pattern repeats and
  no shared component covers it, add one there instead of copying classes.
- Style with Tailwind and theme tokens, not hex values or per-feature CSS
  files. Tokens that only one feature uses live in that feature's theme file
  (such as `defend-the-attack/board-theme.css` with the fixed `defend-board-*`
  palette) and are imported from `globals.css`, the only stylesheet Tailwind
  reads tokens from. SVG attributes read tokens through a palette constant
  (`var(--color-…)`). Keep CSS files for keyframes or selectors Tailwind
  cannot express.
- Prefer guard clauses and early returns for distinct outcomes. Keep the
  success path and error handling easy to follow, and minimize nested
  conditionals. Extract a function or component when it has a clear
  responsibility and makes the flow easier to read.

# Constant conventions

- Give descriptive names to values that represent business rules, limits,
  deadlines, configuration, application states, or communication contracts.
  Avoid numbers or strings whose meaning depends on knowing their context.
- Keep constants close to their owner. Share them within an app when they have
  multiple consumers; use a workspace package when both apps must follow
  exactly the same rule.
- Reuse existing route, form, environment, theme, time, authentication, and error
  catalogs before introducing equivalent constants.
- Include units in names: seconds, milliseconds, bytes, and so on.
- HTML attributes, CSS classes, translation keys, framework route declarations,
  and obvious indices or arithmetic may remain literals. Extract them when they
  represent a decision or contract that needs a name or reuse. Avoid constants
  that merely repeat the same literal without explaining its meaning.
- Preserve existing values and behavior when refactoring constants. Keep
  credentials in environment variables and out of shared catalogs.

# Testing workflow

- Create, update, review, or run tests only when the user explicitly requests it.
- Document known deferred test work without changing test files or configuration.

# Environment file conventions

- Use double quotes around every value in `.env` files and their examples,
  including ports, boolean flags, and empty placeholders.
- Group variables by responsibility and keep each local file and its example in
  the same order. Preserve existing values when reformatting, keep real secrets
  out of examples, and account for the owning loader's interpolation rules.

# Games

- Keep each game in `apps/api/src/games/<game>` and
  `apps/web/src/features/games/<game>`, with its shared rules and types in
  `packages/contracts/games/<game>.js` (or a `<game>/` folder with an
  `index.js` when it grows). Register it in `GAME_DEFINITIONS` and in
  `RoomMatchesService`.
- Expose moves under `getRoomMatchRoute(<GAME_ID>)`
  (`/rooms/:roomId/match/<gameId>/...`), each with a `/guest` variant. Do not
  add game routes directly under `/rooms/:roomId/match`.
- Declare a game's move paths once in its contract (`<GAME>_MOVE_PATH`) and use
  them in the controller with `@MemberMove(path)` and `@GuestMove(path)`, and
  in the web actions. Build request schemas on `matchMemberSchema` or
  `matchTurnSchema`, and accept the guest body with `withGuestAccess(schema)`.
- Store the complete match state in `room_matches.state`. Room reads return
  `match: { gameId, state, ... }`; check `match.gameId` before reading `state`.
- Keep hidden information (hands, decks, secret missions) on the server and
  return a per-viewer view.
- Apply each move through `MatchStateService.applyMove` with the game's
  `MatchGame` (`gameId`, `isFinished`, `toView`). It locks the room, rejects
  finished matches, stores the result, records the finish, and notifies the
  room's event stream. Game rules check `expectedRevision` and the turn. Keep
  every state change on this path and raise `revision` with each one; clients
  rely on the notice and the revision to refresh.
- Events only say what changed (IDs and revision), never state or hidden
  information; each player reads their own view afterwards. `GET /events` is
  the only route browsers call directly; keep every other route behind the
  internal request guard.
- Every other transaction that changes what a room shows (members, host,
  invitation, selected game, match start, a member reconnecting) calls
  `RoomEventsPublisher.notifyRoomChanged` before it commits, so open lobbies
  refresh at once.
- Keep `features/rooms` game-agnostic. Put a game's server actions and API
  calls in its feature. Each action sends its move through a helper in
  `<game>/server/` that calls `sendValidatedMatchMove`, which validates the
  request and viewer before `postMatchAction` sends it.
- Build match screens with the shared match UI in
  `apps/web/src/features/games/components/match` (`PlayerChip`,
  `MatchStatus`).
- Reuse helpers in `apps/api/src/games/shared` (such as `shuffle`) instead of
  copying them.
- Share card game pieces by deck, not by game:
  - `apps/web/src/features/games/cards`: UI for any deck (backs, piles, hidden
    hands, card buttons, selection, and the deal animation).
  - `apps/web/src/features/games/cards/english`: English card faces, labels,
    order, and schema.
  - `packages/contracts/cards/english.js`: English suits, ranks, and card type.
  - `apps/api/src/games/shared/cards`: building decks and dealing hands.
  Keep a card game's own rules in its game folder, and add another deck as a
  sibling of `english`. A deck that belongs to one game, such as the Defend The
  Attack territory deck, stays in that game's contracts and feature.
- Type a game's room with its alias (`DefendTheAttackRoom`, `ThousandRoom`).
- Declare a game's sounds as cues in a plain module (such as Defend The
  Attack's `match-sound-cues.ts`) whose keys derive from what the screen shows,
  and play them with `useSoundCues`. Add clips to `GAME_SOUND`. Only cues that
  call the player back, such as the turn start, set `playsInBackground`. Alert
  the viewer's turn with `useTurnAlert` from `features/games/alerts`.
