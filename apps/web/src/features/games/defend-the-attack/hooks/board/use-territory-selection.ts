import {
  type DefendTheAttackTerritoryId,
  getTerritoryNeighbors,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

export function useTerritorySelection() {
  const [selected, setSelected] = useState<DefendTheAttackTerritoryId | null>(null);
  const neighbors = getTerritoryNeighbors(selected);

  function selectTerritory(territory: DefendTheAttackTerritoryId) {
    setSelected((current) => current === territory ? null : territory);
  }

  function clearSelection() {
    setSelected(null);
  }

  return { selected, neighbors, selectTerritory, setSelected, clearSelection };
}
