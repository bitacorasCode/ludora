import { type BoardTerritory,INITIAL_TERRITORY_ARMIES } from '@ludora/contracts/games/defend-the-attack';

import { BOARD_COLORS, type BoardArtwork } from './board-map-config';

const SINGLE_TROOP_RADIUS = 7;
const NUMBERED_TROOP_RADIUS = 11;
const MAX_LABEL_FONT_SIZE = 16;
const LABEL_FONT_SIZE_FOR_TWO_DIGITS = 14;
const RIM_WIDTH = 1.8;

type BoardTroopsProps = {
  positions: BoardArtwork['troopPositions'];
  territories: BoardTerritory[];
  playerColors: Readonly<Record<string, string>>;
};

export function BoardTroops({ positions, territories, playerColors }: BoardTroopsProps) {
  return (
    <g pointerEvents='none' aria-hidden='true'>
      {territories.map(({ territoryId, memberId, armies }) => {
        const { x, y } = positions[territoryId];
        const hasLabel = armies > INITIAL_TERRITORY_ARMIES;
        const radius = hasLabel ? NUMBERED_TROOP_RADIUS : SINGLE_TROOP_RADIUS;
        const label = String(armies);
        const fontSize = Math.min(MAX_LABEL_FONT_SIZE, (LABEL_FONT_SIZE_FOR_TWO_DIGITS * 2) / label.length);

        return (
          <g key={territoryId}>
            <circle cx={x} cy={y} r={radius + RIM_WIDTH} fill={BOARD_COLORS.troopRim} />
            <circle cx={x} cy={y} r={radius}
              fill={playerColors[memberId]} stroke={BOARD_COLORS.paper} strokeWidth={RIM_WIDTH} />
            {hasLabel && (
              <text x={x} y={y} dy='.35em' textAnchor='middle' fontSize={fontSize} fontWeight={750}
                fill={BOARD_COLORS.paper} stroke={BOARD_COLORS.ink} strokeWidth={1.5} paintOrder='stroke'>{label}</text>
            )}
          </g>
        );
      })}
    </g>
  );
}
