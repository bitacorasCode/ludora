import {
    ENGLISH_JOKER_RANK,
    ENGLISH_RANKS,
    ENGLISH_STANDARD_DECK_SIZE,
    ENGLISH_SUITS,
    type EnglishCard,
} from '@ludora/contracts/cards/english';

type EnglishDecksOptions = {
    deckCount: number;
    jokersPerDeck: number;
};

// IDs such as `1-hearts-10` or `0-joker-1` only tell apart identical cards from different decks.
function createDeck(deckIndex: number, jokerCount: number): EnglishCard[] {
    const standard = ENGLISH_SUITS.flatMap((suit) => ENGLISH_RANKS.map((rank) => ({
        id: `${deckIndex}-${suit}-${rank}`,
        rank,
        suit,
    })));
    const jokers = Array.from({ length: jokerCount }, (_, index) => ({
        id: `${deckIndex}-${ENGLISH_JOKER_RANK}-${index}`,
        rank: ENGLISH_JOKER_RANK,
        suit: null,
    }));

    return [...standard, ...jokers];
}

/** Unshuffled English decks, one after the other. */
export function createEnglishDecks({ deckCount, jokersPerDeck }: EnglishDecksOptions): EnglishCard[] {
    return Array.from({ length: deckCount }, (_, index) => createDeck(index, jokersPerDeck)).flat();
}

/** Total cards in `createEnglishDecks` with the same options. */
export function getEnglishDecksSize({ deckCount, jokersPerDeck }: EnglishDecksOptions) {
    return deckCount * (ENGLISH_STANDARD_DECK_SIZE + jokersPerDeck);
}
