import type { GameId } from '@ludora/contracts/games';

export function getRoomMatchRoute(gameId: GameId) {
    return `rooms/:roomId/match/${gameId}`;
}
