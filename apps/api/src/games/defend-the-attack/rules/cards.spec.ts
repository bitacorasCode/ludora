import { TERRITORY_DECK_CARD_IDS } from '@ludora/contracts/games/defend-the-attack';

import { ANA, BRUNO } from '../../../../test/fixtures/defend-the-attack.js';
import { captureHand, createMatchCards, drawMatchCard } from './cards.js';

describe('createMatchCards', () => {
    it('shuffles every territory card and both wildcards into the stock', () => {
        const { stock, hands } = createMatchCards();

        expect(stock.toSorted()).toEqual([...TERRITORY_DECK_CARD_IDS].toSorted());
        expect(hands).toEqual({});
    });
});

describe('drawMatchCard', () => {
    it('moves the top card of the stock to the hand', () => {
        const cards = drawMatchCard({ stock: ['alaska', 'wild-1'], hands: { [ANA]: ['china'] } }, ANA);

        expect(cards).toEqual({ stock: ['alaska'], hands: { [ANA]: ['china', 'wild-1'] } });
    });

    it('leaves the cards unchanged when the stock is empty', () => {
        const cards = { stock: [], hands: {} };

        expect(drawMatchCard(cards, ANA)).toBe(cards);
    });
});

describe('captureHand', () => {
    it('hands every card of the eliminated player to the eliminator', () => {
        const cards = captureHand({ stock: [], hands: { [ANA]: ['china'], [BRUNO]: ['alaska', 'wild-2'] } }, BRUNO, ANA);

        expect(cards.hands).toEqual({ [ANA]: ['china', 'alaska', 'wild-2'], [BRUNO]: [] });
    });

    it('leaves the cards unchanged when the eliminated player had none', () => {
        const cards = { stock: [], hands: { [ANA]: ['china' as const] } };

        expect(captureHand(cards, BRUNO, ANA)).toBe(cards);
    });
});
