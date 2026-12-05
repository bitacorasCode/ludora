import type { ThousandMeld } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import type { MeldAddControls } from '../meld-add-controls';
import { MeldGroup } from './meld-group';

type PlayerMeldsProps = {
  memberId: string;
  name: string;
  /** Every group on the table; only this player's are shown. */
  melds: readonly ThousandMeld[];
  controls: MeldAddControls;
};

/** The groups one player has laid down, or nothing before they lay down. */
export function PlayerMelds({ memberId, name, melds, controls }: PlayerMeldsProps) {
  const t = useTranslations('Thousand.melds');
  const own = melds.filter((meld) => meld.memberId === memberId);
  if (!own.length) return null;

  return (
    <ul role='list' aria-label={t('label', { name })} className='flex max-w-full flex-wrap justify-center gap-x-4 gap-y-3'>
      {own.map((meld) => (
        <li key={meld.id}>
          <MeldGroup meld={meld} isSubmitting={controls.isSubmitting} isAdding={meld.id === controls.pendingMeldId}
            onAdd={controls.getAddHandler(meld)} />
        </li>
      ))}
    </ul>
  );
}
