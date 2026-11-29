import {
  DEFEND_THE_ATTACK_SEA_CONNECTIONS,
  type DefendTheAttackTerritoryId,
} from '@ludora/contracts/games/defend-the-attack';

import { type BoardArtwork, MUTED_OPACITY, NEIGHBOR_STROKE } from './board-map-config';

type BoardSeaRoutesProps = {
  artwork: Pick<BoardArtwork, 'routes' | 'routeAnchors' | 'wrapMarkers'>;
  selected: DefendTheAttackTerritoryId | null;
};

export function BoardSeaRoutes({ artwork, selected }: BoardSeaRoutesProps) {
  const routes: Readonly<Record<string, string>> = artwork.routes;

  return (
    <>
      <g fill='none' stroke='#31545a' strokeWidth={2.15} strokeDasharray='6 5' strokeLinecap='round'>
        {DEFEND_THE_ATTACK_SEA_CONNECTIONS.map(([from, to]) => {
          const id = `route-${from}-${to}`;
          const isHighlighted = selected === from || selected === to;

          return (
            <path key={id} id={id} d={routes[id]}
              opacity={selected && !isHighlighted ? MUTED_OPACITY : 1}
              strokeWidth={isHighlighted ? 3.5 : undefined}
              stroke={isHighlighted ? NEIGHBOR_STROKE : undefined}
            />
          );
        })}
      </g>
      <g fill='#f7f5f0' stroke='#31545a' strokeWidth={1.25}>
        {artwork.routeAnchors.map(({ x, y }, index) => (
          <circle key={index} cx={x} cy={y} r={2.7} />
        ))}
      </g>
      {artwork.wrapMarkers.map(({ x, y, label }) => (
        <g key={`${label}-${x}`}>
          <circle cx={x} cy={y} r={11} fill='#f7f5f0' stroke='#31545a' strokeWidth={1.3} />
          <text x={x} y={y} fill='#17272d' fontSize={13} fontWeight={700}
            textAnchor='middle' dominantBaseline='central'>
            {label}
          </text>
        </g>
      ))}
    </>
  );
}
