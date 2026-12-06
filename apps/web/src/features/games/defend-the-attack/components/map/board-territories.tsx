import './board-territories.css';

import {
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackContinentId,
  type DefendTheAttackTerritoryId,
} from '@ludora/contracts/games/defend-the-attack';
import type { KeyboardEvent, MouseEvent } from 'react';

import { type BoardArtwork, MUTED_OPACITY, NEIGHBOR_STROKE } from './board-map-config';

const continents = Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[];
const SELECTION_STROKE = '#17272d';
const ISLANDS_WITH_LARGER_TARGETS = ['new-zealand', 'solomon-islands'] as const;
const ISLAND_HIT_STROKE_WIDTH = 32;
const ISLAND_MARKER_HIT_RADIUS = 25;
const ISLAND_LABEL_HIT_BOX = { width: 100, height: 42, ascent: 19 };

type BoardTerritoriesProps = {
  artwork: Pick<BoardArtwork, 'continents' | 'territories' | 'territoryLabels' | 'troopPositions'>;
  selected: DefendTheAttackTerritoryId | null;
  destination?: DefendTheAttackTerritoryId;
  neighbors: ReadonlySet<DefendTheAttackTerritoryId>;
  territoryName: (territory: DefendTheAttackTerritoryId) => string;
  onSelect: (territory: DefendTheAttackTerritoryId) => void;
  onAdjustArmies: (territory: DefendTheAttackTerritoryId, delta: 1 | -1) => void;
  reinforcementTargets: ReadonlySet<DefendTheAttackTerritoryId> | null;
};

export function BoardTerritories({
  artwork, selected, destination, neighbors, territoryName, onSelect, onAdjustArmies, reinforcementTargets,
}: BoardTerritoriesProps) {
  function activateTerritory(territory: DefendTheAttackTerritoryId, delta: 1 | -1 = 1) {
    if (reinforcementTargets) {
      if (reinforcementTargets.has(territory)) onAdjustArmies(territory, delta);
      return;
    }

    onSelect(territory);
  }

  function handleClick(event: MouseEvent<SVGElement>, territory: DefendTheAttackTerritoryId) {
    if (!event.ctrlKey) activateTerritory(territory);
  }

  function handleContextMenu(event: MouseEvent<SVGElement>, territory: DefendTheAttackTerritoryId) {
    const isSecondaryClick = event.button === 2 || event.ctrlKey;

    if (!isSecondaryClick || !reinforcementTargets?.has(territory)) return;

    event.preventDefault();
    onAdjustArmies(territory, -1);
  }

  function handleKeyDown(event: KeyboardEvent<SVGPathElement>, territory: DefendTheAttackTerritoryId) {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    if (!event.repeat) activateTerritory(territory, event.shiftKey ? -1 : 1);
  }

  const paths = continents.map((continent) => (
    <g key={continent} stroke={artwork.continents[continent].stroke} strokeWidth={1.6}
      strokeLinejoin='round' fillRule='evenodd'>
      {DEFEND_THE_ATTACK_CONTINENTS[continent].map((territory) => {
        const { path, fill } = artwork.territories[territory];
        const isSelected = territory === selected || territory === destination;
        const isNeighbor = reinforcementTargets === null && neighbors.has(territory);
        const isMuted = reinforcementTargets
          ? !reinforcementTargets.has(territory) && !isSelected
          : Boolean(selected && !isSelected && !isNeighbor);
        const stroke = isSelected ? SELECTION_STROKE : isNeighbor ? NEIGHBOR_STROKE : undefined;

        return (
          <path
            key={territory}
            id={territory}
            d={path}
            fill={fill}
            opacity={isMuted ? MUTED_OPACITY : 1}
            stroke={stroke}
            strokeWidth={isSelected || isNeighbor ? 3 : undefined}
            role='button'
            tabIndex={0}
            aria-label={territoryName(territory)}
            aria-pressed={isSelected}
            className='cursor-pointer outline-none focus-visible:[stroke:#17272d] focus-visible:[stroke-width:4]'
            onClick={(event) => handleClick(event, territory)}
            onContextMenu={(event) => handleContextMenu(event, territory)}
            onKeyDown={(event) => handleKeyDown(event, territory)}
          />
        );
      })}
    </g>
  ));

  return (
    <g data-board-territories>
      <g aria-hidden='true' className='cursor-pointer'>
        {ISLANDS_WITH_LARGER_TARGETS.map((territory) => {
          const label = artwork.territoryLabels[territory];
          const marker = artwork.troopPositions[territory];
          const { width, height, ascent } = ISLAND_LABEL_HIT_BOX;

          return (
            <g key={territory} data-island-hit-target={territory}
              onClick={(event) => handleClick(event, territory)}
              onContextMenu={(event) => handleContextMenu(event, territory)}>
              <path d={artwork.territories[territory].path} fill='none' stroke='transparent'
                strokeWidth={ISLAND_HIT_STROKE_WIDTH} strokeLinejoin='round' pointerEvents='stroke' />
              <rect x={label.x - width / 2} y={label.y - ascent} width={width} height={height} fill='transparent' />
              <circle cx={marker.x} cy={marker.y} r={ISLAND_MARKER_HIT_RADIUS} fill='transparent' />
            </g>
          );
        })}
      </g>
      {paths}
    </g>
  );
}
