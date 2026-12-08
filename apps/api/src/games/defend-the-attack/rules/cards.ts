import { TERRITORY_DECK_CARD_IDS } from '@ludora/contracts/games/defend-the-attack';

import { shuffle } from '../../shared/shuffle.js';
import type { MatchCards } from './match-state.js';

export function createMatchCards(): MatchCards {
    return { stock: shuffle(TERRITORY_DECK_CARD_IDS), hands: {} };
}

export function captureHand(cards: MatchCards, fromMemberId: string, toMemberId: string): MatchCards {
    const captured = cards.hands[fromMemberId] ?? [];
    if (!captured.length) return cards;

    return {
        ...cards,
        hands: { ...cards.hands, [toMemberId]: [...(cards.hands[toMemberId] ?? []), ...captured], [fromMemberId]: [] },
    };
}

export function drawMatchCard(cards: MatchCards, memberId: string): MatchCards {
    const card = cards.stock.at(-1);
    if (card === undefined) return cards;

    return {
        stock: cards.stock.slice(0, -1),
        hands: { ...cards.hands, [memberId]: [...(cards.hands[memberId] ?? []), card] },
    };
}
