import { ENGLISH_RANKS, ENGLISH_SUITS, type EnglishCard, isEnglishJoker } from '@ludora/contracts/cards/english';

/** Lowest to highest: 2 through king, then ace, then jokers. */
export function getEnglishRankOrder(card: EnglishCard) {
  return isEnglishJoker(card) ? ENGLISH_RANKS.length : ENGLISH_RANKS.indexOf(card.rank);
}

function getSuitOrder(card: EnglishCard) {
  return isEnglishJoker(card) ? ENGLISH_SUITS.length : ENGLISH_SUITS.indexOf(card.suit);
}

/** Sorts by rank, then by suit, so equal cards from different decks stay together. */
export function compareEnglishCards(first: EnglishCard, second: EnglishCard) {
  return getEnglishRankOrder(first) - getEnglishRankOrder(second) || getSuitOrder(first) - getSuitOrder(second);
}
