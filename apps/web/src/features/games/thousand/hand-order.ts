import { isThousandJoker, isThousandRedAce, THOUSAND_RANKS, THOUSAND_SUITS, type ThousandCard } from '@ludora/contracts/games/thousand';

export const HAND_GROUP_KIND = Object.freeze({
  natural: 'natural',
  redAces: 'red-aces',
  jokers: 'jokers',
});

export type HandGroupKind = (typeof HAND_GROUP_KIND)[keyof typeof HAND_GROUP_KIND];
export type HandGroup = { key: string; kind: HandGroupKind; cards: ThousandCard[] };

// Singles first, then pairs, then trios. Four or more of a kind sort with the trios.
const LARGEST_GROUP_TIER = 3;

// Lowest to highest, with the black ace above the king.
function getRankOrder(card: ThousandCard) {
  return card.suit === null ? THOUSAND_RANKS.length : THOUSAND_RANKS.indexOf(card.rank);
}

function getSuitOrder(card: ThousandCard) {
  return card.suit === null ? THOUSAND_SUITS.length : THOUSAND_SUITS.indexOf(card.suit);
}

function compareCards(first: ThousandCard, second: ThousandCard) {
  return getRankOrder(first) - getRankOrder(second) || getSuitOrder(first) - getSuitOrder(second);
}

function groupByRank(cards: readonly ThousandCard[]) {
  const groups = new Map<number, ThousandCard[]>();

  for (const card of [...cards].sort(compareCards)) {
    const rank = getRankOrder(card);
    groups.set(rank, [...groups.get(rank) ?? [], card]);
  }

  return [...groups.values()];
}

function getGroupTier(cards: readonly ThousandCard[]) {
  return Math.min(cards.length, LARGEST_GROUP_TIER);
}

/**
 * Orders a hand for play: single cards, then pairs, then trios or more, each
 * from lowest to highest rank. Wildcards always go last, red aces before jokers.
 */
export function arrangeHand(cards: readonly ThousandCard[]): HandGroup[] {
  const naturals = cards.filter((card) => !isThousandJoker(card) && !isThousandRedAce(card));
  const redAces = cards.filter(isThousandRedAce).sort(compareCards);
  const jokers = cards.filter(isThousandJoker).sort(compareCards);
  const naturalGroups = groupByRank(naturals)
    .sort((first, second) => getGroupTier(first) - getGroupTier(second) || getRankOrder(first[0]) - getRankOrder(second[0]))
    .map((group) => ({ key: `rank-${getRankOrder(group[0])}`, kind: HAND_GROUP_KIND.natural, cards: group }));
  const wildcardGroups = [
    { key: HAND_GROUP_KIND.redAces, kind: HAND_GROUP_KIND.redAces, cards: redAces },
    { key: HAND_GROUP_KIND.jokers, kind: HAND_GROUP_KIND.jokers, cards: jokers },
  ].filter((group) => group.cards.length > 0);

  return [...naturalGroups, ...wildcardGroups];
}
