import type { ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';

import { BOARD_COLORS, type BoardArtwork } from './board-map-config';

type BoardExchangeBonusesProps = {
  bonuses: readonly ReinforcementPlacement[];
  positions: BoardArtwork['troopPositions'];
};

export function BoardExchangeBonuses({ bonuses, positions }: BoardExchangeBonusesProps) {
  return (
    <g className='duration-300 animate-in fade-in-0 motion-reduce:animate-none'>
      {bonuses.map(({ territoryId, armies }) => (
        <text key={territoryId} {...positions[territoryId]} dy='-18' textAnchor='middle' fontSize={24} fontWeight={750}
          fill={BOARD_COLORS.accent} stroke={BOARD_COLORS.paper} strokeWidth={3} strokeLinejoin='round' paintOrder='stroke'>
          +{armies}
        </text>
      ))}
    </g>
  );
}
