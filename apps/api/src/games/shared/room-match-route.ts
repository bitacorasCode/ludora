import type { GameId } from '@ludora/contracts/games';

/** Base path for one game's moves, so games never share a route. */
export function getRoomMatchRoute(gameId: GameId) {
    return `rooms/:roomId/match/${gameId}`;
}
