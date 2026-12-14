# Defend The Attack

A territory conquest game for three to six players on a world map of 42
territories in six continents. Dice decide combat, and each player has a secret
mission.

## Code map

| Area | Location |
| --- | --- |
| Shared rules, constants, and types | `packages/contracts/games/defend-the-attack/` |
| Server rules (pure functions) | `apps/api/src/games/defend-the-attack/rules/` |
| Moves and controller | `apps/api/src/games/defend-the-attack/` |
| Web feature | `apps/web/src/features/games/defend-the-attack/` |

The server stores the complete state, including every hand, mission, and the
stock order, and returns each player a view with only their own hand and
mission (`toDefendTheAttackMatchView`). Every move checks the turn and the
`expectedRevision` and raises the revision. After each move, `applyVictory`
decides whether the match ended.

On the web, `stage.ts` derives a single stage from the match for the viewer,
which drives the controls and the status text. `match-sound-cues.ts` declares
the sounds (see [realtime.md](../realtime.md#sound-cues)).

## Phases

`colors` → `opening-roll` → `initial-placement` → `turns` → `finished`

The current `turn` names the player, the step (`reinforcements`, `attack`, or
`movement`), the round, and whether the player conquered a territory.

### Colors and missions

Players are seated in join order. Each one reserves one of six colors; the
first claimant keeps it. When the last color is chosen, every player receives
a secret mission from a shuffled deck: seven continent and territory missions
plus one elimination mission per player. Players can reopen their mission from
**My mission**.

### Opening roll

Every player rolls one die. Only players tied for the highest roll roll again.
The winner plays first. The server then shuffles the 42 territories, deals
them in turn order with any extras going to the last players, and puts one army
in each.

### Initial placement

Starting with the first player and in seat order, each player places
reinforcements equal to half their territories, rounded down, with a minimum
of three. On the board, selecting an owned territory adds an army to the draft;
right-click or Shift with Enter or Space removes one, and **Undo** removes the
latest. After the last player, the first round of turns begins.

### Turns

1. **Reinforcements**, from the second round on: the same base formula plus a
   bonus for each continent fully owned at the start of the turn, which must be
   placed in that continent (Asia 7, Europe and North America 5, Africa 3,
   South America and Oceania 2). The first round starts directly with attacks.
2. **Attack** from an owned territory with at least two armies against a
   neighboring enemy territory, by land or sea. The attacker rolls up to three
   dice (armies minus one) and the defender up to three (their armies). Dice
   are compared highest first and ties go to the defender. A conquest moves one
   army into the territory.
3. **Movement**, after **Move armies**: armies move along a continuous route of
   the player's own territories and leave at least one army at the origin. The
   moves are applied when the turn ends.

Ending the turn passes play in seat order and skips players without territory.

### Cards and exchanges

The deck has one card per territory, each with a circle, square, or triangle,
and two wildcards. A turn with at least one conquest draws the top card when it
ends, if any remain. Eliminating a player takes all of their cards, and hands
have no limit. Received cards open in a dialog once the dice settle.

During turn reinforcements a player may exchange one set of three cards with
matching or all different symbols; wildcards stand for any symbol. The set goes
to the bottom of the deck and awards 4, 6, 8, 10, 12, 15, then 20 armies,
increasing by five after that. Each exchanged territory the player owns also
receives two armies at once. Exchange counts and territory bonuses are public.

### Victory

A move that completes a mission ends the match. Missions are checked for the
acting player and for the player whose turn starts. Conquering the whole map
also wins (`winner.kind` is `world-domination`), but a completed mission takes
precedence so the winning attack still announces it.

An elimination mission whose target is the holder, or whose target someone
else eliminated, becomes "conquer 24 territories".

## Match screen

- The board zooms, pans by dragging or scrolling, and fits the map to the
  viewport. Selecting a territory highlights its connections.
- **Territory view** lists territories with search, a continent filter, and the
  same turn controls, operable by keyboard.
- Attacks ask for confirmation, then both rows of dice roll over the board; the
  losses, markers, and seat totals change together when the dice settle.
  **Last attack** reviews the latest result.
- Losing the last territory announces the elimination; the player can keep
  watching or leave. The result dialog lets everyone return to the final board
  or go to the catalog.
- Sounds follow the screen: the turn chime, a tick for each army added to or
  removed from a reinforcement or movement draft, a knock when the server
  accepts the reinforcements, dice rolling and
  landing, a token for a conquest, card draws and exchanges, and the victory or
  match-over jingle. With reduced motion the dice do not animate and only the landing
  plays.

The map artwork is based on public-domain Natural Earth data.
