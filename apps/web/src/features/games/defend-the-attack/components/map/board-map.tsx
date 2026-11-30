'use client';

import type { DefendTheAttackTerritoryId, MatchAttackResult, MatchTerritory } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import type { KeyboardEvent, MouseEvent } from 'react';

import type { useTerritorySelection } from '../../hooks/use-territory-selection';
import { BoardAttackHighlight } from './board-attack-highlight';
import type { BoardArtwork } from './board-map-config';
import { BoardSeaRoutes } from './board-sea-routes';
import { BoardTerritories } from './board-territories';
import { BoardTerritoryLabels } from './board-territory-labels';
import { BoardTroops } from './board-troops';

type BoardMapProps = {
  artwork: BoardArtwork;
  territories: MatchTerritory[];
  playerColors: Readonly<Record<string, string>>;
  selection: ReturnType<typeof useTerritorySelection>;
  reinforcementTargets: ReadonlySet<DefendTheAttackTerritoryId> | null;
  attack?: MatchAttackResult | null;
  onAdjustArmies: (territory: DefendTheAttackTerritoryId, delta: 1 | -1) => void;
};

export function BoardMap({ artwork, territories, playerColors, selection, reinforcementTargets, attack, onAdjustArmies }: BoardMapProps) {
  const t = useTranslations('DefendTheAttack');
  const { selected, neighbors, selectTerritory, setSelected, clearSelection } = selection;
  const { x, y, width, height } = artwork.frame;

  function territoryName(territory: DefendTheAttackTerritoryId) {
    return t(`territories.${territory}`).replaceAll('\n', ' ');
  }

  function clearOnBackground(event: MouseEvent<SVGSVGElement>) {
    if (event.target === event.currentTarget) clearSelection();
  }

  function clearOnEscape(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'Escape') clearSelection();
  }

  function adjustArmies(territory: DefendTheAttackTerritoryId, delta: 1 | -1) {
    setSelected(territory);
    onAdjustArmies(territory, delta);
  }

  return (
    <>
      <svg
        viewBox={`${x} ${y} ${width} ${height}`}
        width={width}
        height={height}
        role='group'
        aria-label={t('label')}
        className='block h-auto w-full font-heading'
        onClick={clearOnBackground}
        onKeyDown={clearOnEscape}
      >
        <g aria-hidden='true' pointerEvents='none' fill='none' stroke='#d9e2da' strokeWidth={0.8}>
          {artwork.grid.map((points) => <polyline key={points} points={points} />)}
        </g>
        <BoardTerritories
          artwork={artwork}
          selected={selected}
          neighbors={neighbors}
          territoryName={territoryName}
          onSelect={selectTerritory}
          onAdjustArmies={adjustArmies}
          reinforcementTargets={reinforcementTargets}
        />
        <g aria-hidden='true' pointerEvents='none'>
          <g fill='#54696a' fontSize={14} letterSpacing='.18em' textAnchor='middle' className='uppercase'>
            {Object.entries(artwork.oceans).map(([id, position]) => (
              <text key={id} {...position}>{t(`oceans.${id}`)}</text>
            ))}
          </g>
          <BoardSeaRoutes artwork={artwork} selected={reinforcementTargets ? null : selected} />
          {attack && <BoardAttackHighlight key={attack.revision} attack={attack} artwork={artwork} playerColors={playerColors} />}
          <BoardTroops positions={artwork.troopPositions} territories={territories} playerColors={playerColors} />
          <BoardTerritoryLabels artwork={artwork} />
        </g>
      </svg>
      <p role='status' className='sr-only'>
        {selected && !reinforcementTargets && t('selection', {
          territory: territoryName(selected),
          neighbors: [...neighbors].map(territoryName).join(', '),
        })}
      </p>
    </>
  );
}
