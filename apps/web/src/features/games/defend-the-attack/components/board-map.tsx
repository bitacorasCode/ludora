import {
  DEFEND_THE_ATTACK_CONTINENTS,
  DEFEND_THE_ATTACK_SEA_CONNECTIONS,
  type DefendTheAttackContinentId,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import artwork from '../board-artwork.json';

const continents = Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[];
const territories = Object.values(DEFEND_THE_ATTACK_CONTINENTS).flat();
const routes: Readonly<Record<string, string>> = artwork.routes;

const LABEL_LINE_HEIGHT = 16;

function getLabelAnchor(anchor: string) {
  return anchor === 'start' || anchor === 'end' ? anchor : 'middle';
}

export function BoardMap() {
  const t = useTranslations('DefendTheAttack');
  const { x, y, width, height } = artwork.frame;

  return (
    <svg
      viewBox={`${x} ${y} ${width} ${height}`}
      width={width}
      height={height}
      role='img'
      aria-label={t('label')}
      className='block h-auto w-full font-heading'
    >
      <g aria-hidden='true' fill='none' stroke='#d9e2da' strokeWidth={0.8}>
        {artwork.grid.map((points) => <polyline key={points} points={points} />)}
      </g>
      {continents.map((continent) => (
        <g key={continent} stroke={artwork.continents[continent].stroke} strokeWidth={1.6}
          strokeLinejoin='round' fillRule='evenodd'>
          {DEFEND_THE_ATTACK_CONTINENTS[continent].map((territory) => {
            const { path, fill } = artwork.territories[territory];

            return <path key={territory} id={territory} d={path} fill={fill} />;
          })}
        </g>
      ))}
      <g fill='#54696a' fontSize={14} letterSpacing='.18em' textAnchor='middle' className='uppercase'>
        {Object.entries(artwork.oceans).map(([id, position]) => (
          <text key={id} {...position}>{t(`oceans.${id}`)}</text>
        ))}
      </g>
      <g fill='none' stroke='#31545a' strokeWidth={2.15} strokeDasharray='6 5' strokeLinecap='round'>
        {DEFEND_THE_ATTACK_SEA_CONNECTIONS.map(([from, to]) => {
          const id = `route-${from}-${to}`;

          return <path key={id} id={id} d={routes[id]} />;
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
      <g fill='none' stroke='#627574' strokeWidth={1.15}>
        {artwork.labelLeaders.map((path) => <path key={path} d={path} />)}
      </g>
      <g fill='#17272d' fontWeight={650} paintOrder='stroke' stroke='#f7f5f0' strokeLinejoin='round'>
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
    </svg>
  );
}
