'use client';

import type { AttackResult, BoardTerritory,CardExchange, DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import type { KeyboardEvent, MouseEvent, Ref } from 'react';

import { useTerritoryName } from '../../../hooks/board/use-territory-name';
import type { useTerritorySelection } from '../../../hooks/board/use-territory-selection';
import { BoardAttackHighlight } from './board-attack-highlight';
import { BoardExchangeBonuses } from './board-exchange-bonuses';
import { BOARD_ARTWORK, BOARD_COLORS } from './board-map-config';
import { BoardMovementRoute } from './board-movement-route';
import { BoardSeaRoutes } from './board-sea-routes';
import { BoardTerritories } from './board-territories';
import { BoardTerritoryLabels } from './board-territory-labels';
import { BoardTroops } from './board-troops';

type BoardMapProps = {
  ref?: Ref<SVGSVGElement>;
  territories: BoardTerritory[];
  playerColors: Readonly<Record<string, string>>;
  selection: ReturnType<typeof useTerritorySelection>;
  reinforcementTargets: ReadonlySet<DefendTheAttackTerritoryId> | null;
  attack?: AttackResult | null;
  exchange?: CardExchange | null;
  movementRoute?: readonly DefendTheAttackTerritoryId[] | null;
  onAdjustArmies: (territory: DefendTheAttackTerritoryId, delta: 1 | -1) => void;
};

export function BoardMap({
  ref, territories, playerColors, selection, reinforcementTargets, attack, exchange, movementRoute, onAdjustArmies,
}: BoardMapProps) {
  const t = useTranslations('DefendTheAttack');
  const artwork = BOARD_ARTWORK;
  const territoryName = useTerritoryName();
  const { selected, neighbors, selectTerritory, setSelected, clearSelection } = selection;
  const { x, y, width, height } = artwork.frame;
  const isMoving = movementRoute !== undefined;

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

  function getSelectionAnnouncement() {
    if (!selected || reinforcementTargets) return null;
    if (movementRoute) return t('combat.movementPath', { path: movementRoute.map(territoryName).join(' → ') });

    const territory = territoryName(selected);
    const targets = [...neighbors].map(territoryName).join(', ');
    if (isMoving) return targets ? t('combat.movementReachable', { territory, targets }) : null;

    return t('selection', { territory, neighbors: targets });
  }

  return (
    <>
      <svg
        ref={ref}
        viewBox={`${x} ${y} ${width} ${height}`}
        width={width}
        height={height}
        role='group'
        aria-label={t('label')}
        className='block h-auto w-full font-heading'
        onClick={clearOnBackground}
        onKeyDown={clearOnEscape}
      >
        <g aria-hidden='true' pointerEvents='none' fill='none' stroke={BOARD_COLORS.grid} strokeWidth={0.8}>
          {artwork.grid.map((points) => <polyline key={points} points={points} />)}
        </g>
        <BoardTerritories
          artwork={artwork}
          selected={selected}
          destination={movementRoute?.at(-1)}
          neighbors={neighbors}
          territoryName={territoryName}
          onSelect={selectTerritory}
          onAdjustArmies={adjustArmies}
          reinforcementTargets={reinforcementTargets}
        />
        <g aria-hidden='true' pointerEvents='none'>
          <g fill={BOARD_COLORS.label} fontSize={14} letterSpacing='.18em' textAnchor='middle' className='uppercase'>
            {Object.entries(artwork.oceans).map(([id, position]) => (
              <text key={id} {...position}>{t(`oceans.${id}`)}</text>
            ))}
          </g>
          <BoardSeaRoutes artwork={artwork} selected={reinforcementTargets || isMoving ? null : selected} />
          {attack && <BoardAttackHighlight key={attack.revision} attack={attack} artwork={artwork} playerColors={playerColors} />}
          {movementRoute && <BoardMovementRoute route={movementRoute} artwork={artwork} />}
          <BoardTroops positions={artwork.troopPositions} territories={territories} playerColors={playerColors} />
          <BoardTerritoryLabels artwork={artwork} />
          {exchange && <BoardExchangeBonuses key={exchange.revision} bonuses={exchange.territoryBonuses} positions={artwork.troopPositions} />}
        </g>
      </svg>
      <p role='status' className='sr-only'>{getSelectionAnnouncement()}</p>
    </>
  );
}
