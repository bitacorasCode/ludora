import { TERRITORY_DECK_CARD_IDS, type TerritoryDeckCardId } from '@ludora/contracts/cards/territory';
import type { DefendTheAttackMatchView, MatchOpening } from '@ludora/contracts/games/defend-the-attack';

import { shuffle } from '../../shared/shuffle.js';

type MatchCards = {
    stock: TerritoryDeckCardId[];
    hands: Record<string, TerritoryDeckCardId[]>;
};

export type DefendTheAttackMatchState = MatchOpening & { cards: MatchCards };

export function createMatchCards(): MatchCards {
    return { stock: shuffle(TERRITORY_DECK_CARD_IDS), hands: {} };
}

export function drawMatchCard(cards: MatchCards, memberId: string): MatchCards {
    const card = cards.stock.at(-1);
    if (card === undefined) return cards;

    return {
        stock: cards.stock.slice(0, -1),
        hands: { ...cards.hands, [memberId]: [...(cards.hands[memberId] ?? []), card] },
    };
}

export function toDefendTheAttackMatchView({ cards, ...board }: DefendTheAttackMatchState, memberId: string): DefendTheAttackMatchView {
    return { ...board, cards: { stockCount: cards.stock.length, hand: cards.hands[memberId] ?? [] } };
}
