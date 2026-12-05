import { getThousandGroupProblem, type ThousandCard, type ThousandMeld } from '@ludora/contracts/games/thousand';

import type { ThousandPendingState } from './moves';

/** How table groups offer the viewer's selected cards a place. */
export type MeldAddControls = {
  isSubmitting: boolean;
  /** The group receiving the viewer's cards while the request runs. */
  pendingMeldId: string | null;
  /** Returns a handler only when the selected cards can join this group. */
  getAddHandler: (meld: ThousandMeld) => (() => void) | undefined;
};

type MeldAddControlsOptions = {
  selected: readonly ThousandCard[];
  canExtend: boolean;
  pending: ThousandPendingState;
  onAdd: (meldId: string) => void;
};

export function createMeldAddControls({ selected, canExtend, pending, onAdd }: MeldAddControlsOptions): MeldAddControls {
  function getAddHandler(meld: ThousandMeld) {
    if (!canExtend || selected.length === 0) return undefined;
    if (getThousandGroupProblem([...meld.cards, ...selected]) !== null) return undefined;

    return () => onAdd(meld.id);
  }

  return { isSubmitting: pending.isSubmitting, pendingMeldId: pending.meldId, getAddHandler };
}
