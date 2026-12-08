import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';

import { BOARD_COLORS, type BoardArtwork, NEIGHBOR_STROKE } from './board-map-config';

const ROUTE_ENDPOINT_RADIUS = 15;

type BoardMovementRouteProps = {
  route: readonly DefendTheAttackTerritoryId[];
  artwork: Pick<BoardArtwork, 'routes' | 'troopPositions'>;
};

export function BoardMovementRoute({ route, artwork }: BoardMovementRouteProps) {
  const seaRoutes: Readonly<Record<string, string>> = artwork.routes;
  const { troopPositions } = artwork;
  const origin = troopPositions[route[0]];
  const destination = troopPositions[route[route.length - 1]];
  const segments = route.slice(1).map((to, index) => {
    const from = route[index];
    const sea = seaRoutes[`route-${from}-${to}`] ?? seaRoutes[`route-${to}-${from}`];
    const start = troopPositions[from];
    const end = troopPositions[to];

    return { to, sea: Boolean(sea), path: sea ?? `M${start.x},${start.y}L${end.x},${end.y}` };
  });

  return (
    <g aria-hidden='true' fill='none' pointerEvents='none' strokeLinecap='round'>
      {segments.map(({ to, sea, path }) => (
        <g key={to}>
          <path d={path} stroke={BOARD_COLORS.paper} strokeWidth={6} vectorEffect='non-scaling-stroke' />
          <path d={path} stroke={NEIGHBOR_STROKE} strokeWidth={2.5}
            strokeDasharray={sea ? '4 4' : undefined} vectorEffect='non-scaling-stroke' />
        </g>
      ))}
      <circle cx={origin.x} cy={origin.y} r={ROUTE_ENDPOINT_RADIUS}
        stroke={NEIGHBOR_STROKE} strokeWidth={2} vectorEffect='non-scaling-stroke' />
      <circle cx={destination.x} cy={destination.y}
        r={ROUTE_ENDPOINT_RADIUS} stroke={NEIGHBOR_STROKE} strokeWidth={3} vectorEffect='non-scaling-stroke' />
    </g>
  );
}
