'use client';

import { useState } from 'react';

type IdentifiedCard = { id: string };

/**
 * Cards the viewer selected, in the order they picked them. Only cards still in
 * `available` count, so cards that leave the hand drop out on their own.
 */
export function useCardSelection<TCard extends IdentifiedCard>(available: readonly TCard[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = selectedIds.flatMap((id) => available.find((card) => card.id === id) ?? []);
  const selectedSet = new Set(selected.map(({ id }) => id));

  function toggle(cardId: string) {
    setSelectedIds((ids) => ids.includes(cardId) ? ids.filter((id) => id !== cardId) : [...ids, cardId]);
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  return { selected, selectedSet, toggle, clearSelection };
}
