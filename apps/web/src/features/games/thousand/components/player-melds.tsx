import type { ThousandMeld } from '@ludora/contracts/games/thousand';

import { MeldGroup } from './meld-group';

type PlayerMeldsProps = {
  label: string;
  melds: ThousandMeld[];
  isSubmitting: boolean;
  /** The group receiving the viewer's cards while the request runs. */
  pendingMeldId: string | null;
  getAddHandler: (meld: ThousandMeld) => (() => void) | undefined;
};

/** The groups one player has laid down. */
export function PlayerMelds({ label, melds, isSubmitting, pendingMeldId, getAddHandler }: PlayerMeldsProps) {
  return (
    <ul role='list' aria-label={label} className='flex max-w-full flex-wrap justify-center gap-x-4 gap-y-3'>
      {melds.map((meld) => (
        <li key={meld.id}>
          <MeldGroup meld={meld} isSubmitting={isSubmitting} isAdding={meld.id === pendingMeldId}
            onAdd={getAddHandler(meld)} />
        </li>
      ))}
    </ul>
  );
}
