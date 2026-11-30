import { THOUSAND_DECK_COUNT, THOUSAND_JOKERS_PER_DECK } from '@ludora/contracts/games/thousand';

import { createEnglishDecks } from '../../shared/cards/english-deck.js';
import { shuffle } from '../../shared/shuffle.js';

export const THOUSAND_DECKS = { deckCount: THOUSAND_DECK_COUNT, jokersPerDeck: THOUSAND_JOKERS_PER_DECK };

export function createShuffledThousandDeck() {
    return shuffle(createEnglishDecks(THOUSAND_DECKS));
}
