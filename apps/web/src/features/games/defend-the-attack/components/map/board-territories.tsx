import {
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackContinentId,
  type DefendTheAttackTerritoryId,
} from '@ludora/contracts/games/defend-the-attack';
import type { KeyboardEvent, MouseEvent } from 'react';

import { type BoardArtwork, MUTED_OPACITY, NEIGHBOR_STROKE } from './board-map-config';

const continents = Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[];
const SELECTION_STROKE = '#17272d';

type BoardTerritoriesProps = {
  artwork: Pick<BoardArtwork, 'continents' | 'territories'>;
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

  function handleClick(event: MouseEvent<SVGPathElement>, territory: DefendTheAttackTerritoryId) {
    if (!event.ctrlKey) activateTerritory(territory);
  }

  function handleContextMenu(event: MouseEvent<SVGPathElement>, territory: DefendTheAttackTerritoryId) {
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

  return continents.map((continent) => (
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
            className='cursor-pointer outline-none hover:[stroke:#0f5961] hover:[stroke-width:3] focus-visible:[stroke:#17272d] focus-visible:[stroke-width:4]'
            onClick={(event) => handleClick(event, territory)}
            onContextMenu={(event) => handleContextMenu(event, territory)}
            onKeyDown={(event) => handleKeyDown(event, territory)}
          />
        );
      })}
    </g>
  ));
}
