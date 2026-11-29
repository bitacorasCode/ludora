import { INITIAL_TERRITORY_ARMIES, LARGE_TROOP_VALUE, type MatchTerritory } from '@ludora/contracts/games/defend-the-attack';

import type { BoardArtwork } from './board-map-config';

const SINGLE_TROOP_RADIUS = 7;
const LARGE_TROOP_RADIUS = 11;
const RIM_WIDTH = 1.8;

type BoardTroopsProps = {
  positions: BoardArtwork['troopPositions'];
  territories: MatchTerritory[];
  playerColors: Readonly<Record<string, string>>;
};

export function BoardTroops({ positions, territories, playerColors }: BoardTroopsProps) {
  return (
    <g pointerEvents='none' aria-hidden='true'>
      {territories.map(({ territoryId, memberId, armies }) => {
        const { x, y } = positions[territoryId];
        const radius = armies >= LARGE_TROOP_VALUE ? LARGE_TROOP_RADIUS : SINGLE_TROOP_RADIUS;

        return (
          <g key={territoryId}>
            <circle cx={x} cy={y} r={radius + RIM_WIDTH} fill='#253b40' />
            <circle cx={x} cy={y} r={radius}
              fill={playerColors[memberId]} stroke='#f7f5f0' strokeWidth={RIM_WIDTH} />
            {armies > INITIAL_TERRITORY_ARMIES && (
              <text x={x} y={y} dy='.35em' textAnchor='middle' fontSize={radius * 1.4} fontWeight={750}
                fill='#f7f5f0' stroke='#17272d' strokeWidth={1.5} paintOrder='stroke'>{armies}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}
