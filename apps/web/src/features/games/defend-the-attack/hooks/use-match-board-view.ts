import { useEffect, useRef, useState } from 'react';

const BOARD_VIEW = { map: 'map', expanded: 'expanded', territories: 'territories' } as const;
type BoardView = (typeof BOARD_VIEW)[keyof typeof BOARD_VIEW];

export function useMatchBoardView() {
  const [view, setView] = useState<BoardView>(BOARD_VIEW.map);
  const isExpanded = view === BOARD_VIEW.expanded;
  const showTerritories = view === BOARD_VIEW.territories;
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

  return { isExpanded, showTerritories, territorySelect, mapViewTrigger, toggleBoard, viewTerritories, viewMap, restoreTerritoryFocus };
}
