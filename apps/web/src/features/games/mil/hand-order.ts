import { isMilJoker, isMilRedAce, MIL_RANKS, MIL_SUITS, type MilCard } from '@ludora/contracts/games/mil';

export const HAND_GROUP_KIND = Object.freeze({
  natural: 'natural',
  redAces: 'red-aces',
  jokers: 'jokers',
});

export type HandGroupKind = (typeof HAND_GROUP_KIND)[keyof typeof HAND_GROUP_KIND];
export type HandGroup = { key: string; kind: HandGroupKind; cards: MilCard[] };

// Singles first, then pairs, then trios. Four or more of a kind sort with the trios.
const LARGEST_GROUP_TIER = 3;

// Lowest to highest, with the black ace above the king.
function getRankOrder(card: MilCard) {
  return card.suit === null ? MIL_RANKS.length : MIL_RANKS.indexOf(card.rank);
}

function getSuitOrder(card: MilCard) {
  return card.suit === null ? MIL_SUITS.length : MIL_SUITS.indexOf(card.suit);
}

function compareCards(first: MilCard, second: MilCard) {
  return getRankOrder(first) - getRankOrder(second) || getSuitOrder(first) - getSuitOrder(second);
}

function groupByRank(cards: readonly MilCard[]) {
  const groups = new Map<number, MilCard[]>();

  for (const card of [...cards].sort(compareCards)) {
    const rank = getRankOrder(card);
    groups.set(rank, [...groups.get(rank) ?? [], card]);
  }

  return [...groups.values()];
}

function getGroupTier(cards: readonly MilCard[]) {
  return Math.min(cards.length, LARGEST_GROUP_TIER);
}

/**
 * Orders a hand for play: single cards, then pairs, then trios or more, each
 * from lowest to highest rank. Wildcards always go last, red aces before jokers.
 */
export function arrangeHand(cards: readonly MilCard[]): HandGroup[] {
  const naturals = cards.filter((card) => !isMilJoker(card) && !isMilRedAce(card));
  const redAces = cards.filter(isMilRedAce).sort(compareCards);
  const jokers = cards.filter(isMilJoker).sort(compareCards);
  const naturalGroups = groupByRank(naturals)
    .sort((first, second) => getGroupTier(first) - getGroupTier(second) || getRankOrder(first[0]) - getRankOrder(second[0]))
    .map((group) => ({ key: `rank-${getRankOrder(group[0])}`, kind: HAND_GROUP_KIND.natural, cards: group }));
  const wildcardGroups = [
    { key: HAND_GROUP_KIND.redAces, kind: HAND_GROUP_KIND.redAces, cards: redAces },
    { key: HAND_GROUP_KIND.jokers, kind: HAND_GROUP_KIND.jokers, cards: jokers },
  ].filter((group) => group.cards.length > 0);

  return [...naturalGroups, ...wildcardGroups];
}
