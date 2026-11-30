import { isEnglishJoker } from '@ludora/contracts/cards/english';
import { isThousandRedAce, type ThousandCard } from '@ludora/contracts/games/thousand';

import { compareEnglishCards, getEnglishRankOrder } from '../cards/english/card-order';

export const HAND_GROUP_KIND = Object.freeze({
  natural: 'natural',
  redAces: 'red-aces',
  jokers: 'jokers',
});

export type HandGroupKind = (typeof HAND_GROUP_KIND)[keyof typeof HAND_GROUP_KIND];
export type HandGroup = { key: string; kind: HandGroupKind; cards: ThousandCard[] };

// Singles first, then pairs, then trios. Four or more of a kind sort with the trios.
const LARGEST_GROUP_TIER = 3;

function groupByRank(cards: readonly ThousandCard[]) {
  const groups = new Map<number, ThousandCard[]>();

  for (const card of [...cards].sort(compareEnglishCards)) {
    const rank = getEnglishRankOrder(card);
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
  const naturals = cards.filter((card) => !isEnglishJoker(card) && !isThousandRedAce(card));
  const redAces = cards.filter(isThousandRedAce).sort(compareEnglishCards);
  const jokers = cards.filter(isEnglishJoker).sort(compareEnglishCards);
  const naturalGroups = groupByRank(naturals)
    .sort((first, second) => getGroupTier(first) - getGroupTier(second) || getEnglishRankOrder(first[0]) - getEnglishRankOrder(second[0]))
    .map((group) => ({ key: `rank-${getEnglishRankOrder(group[0])}`, kind: HAND_GROUP_KIND.natural, cards: group }));
  const wildcardGroups = [
    { key: HAND_GROUP_KIND.redAces, kind: HAND_GROUP_KIND.redAces, cards: redAces },
    { key: HAND_GROUP_KIND.jokers, kind: HAND_GROUP_KIND.jokers, cards: jokers },
  ].filter((group) => group.cards.length > 0);

  return [...naturalGroups, ...wildcardGroups];
}
