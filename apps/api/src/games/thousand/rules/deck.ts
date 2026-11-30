import {
    THOUSAND_DECK_COUNT,
    THOUSAND_JOKER_RANK,
    THOUSAND_JOKERS_PER_DECK,
    THOUSAND_RANKS,
    THOUSAND_SUITS,
    type ThousandCard,
} from '@ludora/contracts/games/thousand';

import { shuffle } from '../../shared/shuffle.js';

// IDs only distinguish identical cards from different decks; they carry no position.
function createDeck(deckIndex: number): ThousandCard[] {
    const standard = THOUSAND_SUITS.flatMap((suit) => THOUSAND_RANKS.map((rank) => ({
        id: `${deckIndex}-${suit}-${rank}`,
        rank,
        suit,
    })));
    const jokers = Array.from({ length: THOUSAND_JOKERS_PER_DECK }, (_, index) => ({
        id: `${deckIndex}-${THOUSAND_JOKER_RANK}-${index}`,
        rank: THOUSAND_JOKER_RANK,
        suit: null,
    }));

    return [...standard, ...jokers];
}

export function createShuffledThousandDeck() {
    return shuffle(Array.from({ length: THOUSAND_DECK_COUNT }, (_, index) => createDeck(index)).flat());
}
