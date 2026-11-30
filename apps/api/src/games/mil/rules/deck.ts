import {
    MIL_DECK_COUNT,
    MIL_JOKER_RANK,
    MIL_JOKERS_PER_DECK,
    MIL_RANKS,
    MIL_SUITS,
    type MilCard,
} from '@ludora/contracts/games/mil';

import { shuffle } from '../../shared/shuffle.js';

// IDs only distinguish identical cards from different decks; they carry no position.
function createDeck(deckIndex: number): MilCard[] {
    const standard = MIL_SUITS.flatMap((suit) => MIL_RANKS.map((rank) => ({
        id: `${deckIndex}-${suit}-${rank}`,
        rank,
        suit,
    })));
    const jokers = Array.from({ length: MIL_JOKERS_PER_DECK }, (_, index) => ({
        id: `${deckIndex}-${MIL_JOKER_RANK}-${index}`,
        rank: MIL_JOKER_RANK,
        suit: null,
    }));

    return [...standard, ...jokers];
}

export function createShuffledMilDeck() {
    return shuffle(Array.from({ length: MIL_DECK_COUNT }, (_, index) => createDeck(index)).flat());
}
