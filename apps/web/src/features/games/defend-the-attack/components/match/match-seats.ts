import type { MatchSeatPlayer } from './match-seat';

export function findPlayer(players: readonly MatchSeatPlayer[], memberId: string | null | undefined) {
  return players.find((player) => player.memberId === memberId);
}

export function getMatchSeats(players: readonly MatchSeatPlayer[], memberId: string) {
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = viewerIndex === -1 ? undefined : players[viewerIndex];
  const turnOrder = viewer
    ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)]
    : players;

  return {
    viewer,
    opponents: {
      left: turnOrder.at(-1),
      farSide: turnOrder.slice(1, -1).reverse(),
      right: turnOrder[0],
    },
  };
}
