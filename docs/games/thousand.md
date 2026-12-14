# Thousand

Thousand (*Mil* in Spanish) is a card game for two to five players, played with
two standard decks and four jokers.

## Rules on the server

Jokers and red aces are wildcards (`isThousandWildcard`); black aces are
ordinary cards. The match row stores the complete state, including the stock
order and every hand. Room reads and move responses return only the viewer's
table, built by `toThousandMatchView`. It contains the viewer's own hand, card
counts for the other seats, the stock size, and the whole discard pile.
`drawnCardIds` lists the cards from the viewer's latest draw and stays empty
for everyone else, so other players never learn which card came from the
stock.

To decide who goes first, each eligible player draws one card from a shuffled
deck. Jokers rank highest, followed by A, K, Q, and so on down to 2. Suits do
not matter. Ties for the highest card advance only the tied players to another
draw. The winner's previous seat deals 12 cards to everyone from a fresh
shuffle and turns up the first discard. Turns pass in seat order.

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

A player who runs out of cards, by discarding the last one or by laying
everything down, wins and the match moves to `finished`.

## Match screen

The match page starts with each player drawing a card from their seat. The
highest card plays first and tied players draw again. Players who watch the
draw end see everyone's card for two seconds, with the winner's highlighted,
and then the deal: card backs fly from the stock to every seat while hands and
counters fill up, unless the system asks for reduced motion.

The viewer's seat, hand, turn buttons, and the game title stay docked at the
bottom of the screen while the table scrolls. Other players appear above with
their hands seen from behind and a card count. The stock and the discard pile
show their counts as badges and become the draw buttons on the viewer's turn;
the discard pile shows only its top card. Cards in laid-down groups and
lay-down slots are smaller and show the rank in the corner with one large suit
in the middle.

Each player sees only their own hand: single cards first, then pairs, then
trios or more, each from lowest to highest. Wildcards always sit at the right
end, separated from the rest and from each other. The cards just drawn are
marked **New** during that turn.

Players select cards in their hand to play them. Before their first lay-down, a
**Lay down** panel beside the piles shows three trio slots: pressing a slot's
empty place moves the selected cards there, and each slot says what it is
missing. **Lay down** sends all three once the second lap has started.
Afterwards the viewer's groups take that place, and players can lay down a
selected group or use **Add here** on any group on the table that the selection
fits. A turn ends by discarding one selected card.

## Shared card pieces

Card games share pieces by deck, not by game:

- `apps/web/src/features/games/cards`: card backs, piles, hidden hands,
  pressable cards, selection, and the deal animation, for any deck. Games mark
  where cards leave from with `data-card-deal-source` and each seat with
  `data-card-deal-target`.
- `apps/web/src/features/games/cards/english`: the English card face, spoken
  card names from the `Cards.english` messages, card order, and schema.
- `packages/contracts/cards/english.js`: suits, ranks, and the card type.
- `apps/api/src/games/shared/cards`: building decks and dealing hands.
