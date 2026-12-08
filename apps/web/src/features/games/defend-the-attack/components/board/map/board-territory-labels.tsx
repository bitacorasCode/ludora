import { DEFEND_THE_ATTACK_CONTINENTS } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { BOARD_COLORS, type BoardArtwork } from './board-map-config';

const territories = Object.values(DEFEND_THE_ATTACK_CONTINENTS).flat();
const LABEL_LINE_HEIGHT = 16;

function getLabelAnchor(anchor: string) {
  return anchor === 'start' || anchor === 'end' ? anchor : 'middle';
}

type BoardTerritoryLabelsProps = {
  artwork: Pick<BoardArtwork, 'labelLeaders' | 'territoryLabels' | 'countryLabels'>;
};

export function BoardTerritoryLabels({ artwork }: BoardTerritoryLabelsProps) {
  const t = useTranslations('DefendTheAttack');

  return (
    <>
      <g fill='none' stroke={BOARD_COLORS.leader} strokeWidth={1.15}>
        {artwork.labelLeaders.map((path) => <path key={path} d={path} />)}
      </g>
      <g fill={BOARD_COLORS.ink} fontWeight={650} paintOrder='stroke' stroke={BOARD_COLORS.paper} strokeLinejoin='round'>
        {territories.map((territory) => {
          const { x, y, anchor } = artwork.territoryLabels[territory];

          return (
            <text key={territory} textAnchor={getLabelAnchor(anchor)} fontSize={16} strokeWidth={3.1}>
              {t(`territories.${territory}`).split('\n').map((line, index) => (
                <tspan key={line} x={x} y={y + index * LABEL_LINE_HEIGHT}>{line}</tspan>
              ))}
            </text>
          );
        })}
        {Object.entries(artwork.countryLabels).map(([id, { x, y, anchor }]) => (
          <text key={id} x={x} y={y} textAnchor={getLabelAnchor(anchor)} fontSize={12} strokeWidth={2.6}>
            {t(`countryLabels.${id}`)}
          </text>
        ))}
      </g>
    </>
  );
}
