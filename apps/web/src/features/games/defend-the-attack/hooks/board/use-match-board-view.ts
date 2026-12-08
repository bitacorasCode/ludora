import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';
import { useEffect, useRef, useState } from 'react';

const BOARD_VIEW = { map: 'map', expanded: 'expanded', territories: 'territories' } as const;
type BoardView = (typeof BOARD_VIEW)[keyof typeof BOARD_VIEW];

export type MatchBoardView = ReturnType<typeof useMatchBoardView>;

/** Whether the board shows the map, the expanded map, or the territory list, and where focus returns between them. */
export function useMatchBoardView() {
  const [view, setView] = useState<BoardView>(BOARD_VIEW.map);
  const isExpanded = view === BOARD_VIEW.expanded;
  const showTerritories = view === BOARD_VIEW.territories;
  const boardRef = useRef<SVGSVGElement>(null);
  const territorySelect = useRef<HTMLSelectElement>(null);
  const mapViewTrigger = useRef<HTMLButtonElement>(null);
  const wasTerritoryView = useRef(false);

  useEffect(() => {
    if (wasTerritoryView.current && !showTerritories) mapViewTrigger.current?.focus();
    wasTerritoryView.current = showTerritories;
  }, [showTerritories]);

  function toggleBoard() {
    setView(isExpanded ? BOARD_VIEW.map : BOARD_VIEW.expanded);
  }

  function viewTerritories() {
    setView(BOARD_VIEW.territories);
  }

  function viewMap() {
    setView(BOARD_VIEW.map);
  }

  function restoreTerritoryFocus(event?: Event) {
    if (!territorySelect.current) return;
    event?.preventDefault();
    territorySelect.current.focus({ preventScroll: true });
  }

  /** Returns focus to `territoryId` on the map, or to the territory list when it is showing. */
  function focusTerritory(territoryId: DefendTheAttackTerritoryId | null) {
    if (showTerritories) {
      restoreTerritoryFocus();
      return;
    }
    if (!territoryId) return;

    const territory = boardRef.current?.getElementById(territoryId);
    if (territory instanceof SVGElement) territory.focus({ preventScroll: true });
  }

  return {
    isExpanded, showTerritories, boardRef, territorySelect, mapViewTrigger,
    toggleBoard, viewTerritories, viewMap, restoreTerritoryFocus, focusTerritory,
  };
}
