import type { MilMatchView } from '@ludora/contracts/games/mil';

import type { MilMatchState } from './mil-state.js';

/** Hides the stock order and every hand except the viewer's own. */
export function toMilMatchView(state: MilMatchState, viewerMemberId: string): MilMatchView {
    const { firstPlayerDraw: { deck: _deck, ...firstPlayerDraw }, stock, hands, lastDraw, ...shared } = state;

    return {
        ...shared,
        players: state.players.map((player) => ({ ...player, handCount: hands[player.memberId]?.length ?? 0 })),
        firstPlayerDraw,
        stockCount: stock.length,
        hand: hands[viewerMemberId] ?? [],
        lastDraw: lastDraw && { memberId: lastDraw.memberId, source: lastDraw.source, cardCount: lastDraw.cardCount },
        drawnCardIds: lastDraw?.memberId === viewerMemberId ? lastDraw.cardIds : [],
    };
}
