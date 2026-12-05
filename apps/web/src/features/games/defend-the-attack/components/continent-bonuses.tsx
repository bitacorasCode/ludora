import {
  CONTINENT_REINFORCEMENTS,
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackContinentId,
} from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import type { BoardArtwork } from './map/board-map-config';

const continents = (Object.keys(DEFEND_THE_ATTACK_CONTINENTS) as DefendTheAttackContinentId[])
  .sort((first, second) => CONTINENT_REINFORCEMENTS[second] - CONTINENT_REINFORCEMENTS[first]);

export function ContinentBonuses({ artwork }: { artwork: BoardArtwork['continents'] }) {
  const name = useTranslations('DefendTheAttack.continents');
  const t = useTranslations('DefendTheAttack.reinforcements');

  return (
    <ul role='list' aria-label={t('continentBonuses')}
      className='w-fit max-w-full space-y-1 px-2.5 py-2 text-xs'>
      {continents.map((continent) => (
        <li key={continent} className='flex items-baseline gap-1.5'>
          <span aria-hidden='true' className='size-2.5 shrink-0 self-center rounded-full'
            style={{ backgroundColor: artwork[continent].swatch }} />
          <span>{name(continent)}</span>
          <span className='ms-auto whitespace-nowrap font-semibold tabular-nums'>{t('bonus', { count: CONTINENT_REINFORCEMENTS[continent] })}</span>
        </li>
      ))}
    </ul>
  );
}
