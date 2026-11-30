'use client';

import {
  getThousandGroupProblem,
  THOUSAND_INITIAL_MELD_GROUP_COUNT,
  THOUSAND_MIN_GROUP_SIZE,
  type ThousandCard,
} from '@ludora/contracts/games/thousand';
import { useState } from 'react';

const EMPTY_DRAFT: string[][] = Array.from({ length: THOUSAND_INITIAL_MELD_GROUP_COUNT }, () => []);

function pickCards(hand: readonly ThousandCard[], ids: readonly string[]) {
  return ids.flatMap((id) => hand.find((card) => card.id === id) ?? []);
}

/**
 * Tracks the cards the viewer selected and the three trios they are preparing
 * for their first lay-down. Cards that leave the hand drop out automatically.
 */
export function useMeldSelection(hand: readonly ThousandCard[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draftIds, setDraftIds] = useState<string[][]>(EMPTY_DRAFT);
  const handIds = new Set(hand.map(({ id }) => id));
  const draft = draftIds.map((group) => pickCards(hand, group.filter((id) => handIds.has(id))));
  const draftedIds = new Set(draft.flat().map(({ id }) => id));
  const selected = pickCards(hand, selectedIds.filter((id) => handIds.has(id) && !draftedIds.has(id)));
  const selectedSet = new Set(selected.map(({ id }) => id));
  const looseCards = hand.filter((card) => !draftedIds.has(card.id));
  const draftProblems = draft.map((group) => getThousandGroupProblem(group, THOUSAND_MIN_GROUP_SIZE));

  function toggle(cardId: string) {
    setSelectedIds((ids) => ids.includes(cardId) ? ids.filter((id) => id !== cardId) : [...ids, cardId]);
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  /** Whether the selection still fits in this draft trio. */
  function canMoveSelectionTo(index: number) {
    return selected.length > 0 && draft[index].length + selected.length <= THOUSAND_MIN_GROUP_SIZE;
  }

  function moveSelectionTo(index: number) {
    if (!canMoveSelectionTo(index)) return;

    const ids = selected.map(({ id }) => id);
    setDraftIds(draft.map((group, position) => [...group.map(({ id }) => id), ...(position === index ? ids : [])]));
    setSelectedIds([]);
  }

  function returnToHand(cardId: string) {
    setDraftIds(draft.map((group) => group.flatMap(({ id }) => id === cardId ? [] : [id])));
  }

  function resetDraft() {
    setDraftIds(EMPTY_DRAFT);
  }

  return {
    selected, selectedSet, looseCards, draft, draftProblems,
    isDraftReady: draftProblems.every((problem) => problem === null),
    toggle, clearSelection, canMoveSelectionTo, moveSelectionTo, returnToHand, resetDraft,
  };
}
