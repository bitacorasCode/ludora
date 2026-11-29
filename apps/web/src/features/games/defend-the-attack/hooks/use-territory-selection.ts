import {
  DEFEND_THE_ATTACK_LAND_CONNECTIONS,
  DEFEND_THE_ATTACK_SEA_CONNECTIONS,
  type DefendTheAttackTerritoryId,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

const connections = [...DEFEND_THE_ATTACK_LAND_CONNECTIONS, ...DEFEND_THE_ATTACK_SEA_CONNECTIONS];

function getNeighbors(territory: DefendTheAttackTerritoryId | null) {
  const neighbors = new Set<DefendTheAttackTerritoryId>();

  if (!territory) return neighbors;

  for (const [from, to] of connections) {
    if (from === territory) neighbors.add(to);
    if (to === territory) neighbors.add(from);
  }

  return neighbors;
}

export function useTerritorySelection() {
  const [selected, setSelected] = useState<DefendTheAttackTerritoryId | null>(null);
  const neighbors = getNeighbors(selected);

  function selectTerritory(territory: DefendTheAttackTerritoryId) {
    setSelected((current) => current === territory ? null : territory);
  }

  function clearSelection() {
    setSelected(null);
  }

  return { selected, neighbors, selectTerritory, setSelected, clearSelection };
}
