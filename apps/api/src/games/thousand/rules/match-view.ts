import type { ThousandMatchView } from '@ludora/contracts/games/thousand';

import type { ThousandMatchState } from './thousand-state.js';

/** Hides the stock order and every hand except the viewer's own. */
export function toThousandMatchView(state: ThousandMatchState, viewerMemberId: string): ThousandMatchView {
    const {
        firstPlayerDraw: { deck: _deck, ...firstPlayerDraw }, stock, hands, lastDraw, laidDownTurns, ...shared
    } = state;

    return {
        ...shared,
        players: state.players.map((player) => ({
            ...player,
            handCount: hands[player.memberId]?.length ?? 0,
            laidDownTurn: laidDownTurns[player.memberId] ?? null,
        })),
        firstPlayerDraw,
        stockCount: stock.length,
        hand: hands[viewerMemberId] ?? [],
        lastDraw: lastDraw && { memberId: lastDraw.memberId, source: lastDraw.source, cardCount: lastDraw.cardCount },
        drawnCardIds: lastDraw?.memberId === viewerMemberId ? lastDraw.cardIds : [],
    };
}
