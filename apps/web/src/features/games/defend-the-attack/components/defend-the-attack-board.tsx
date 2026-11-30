import { useTranslations } from 'next-intl';

import { PageTitle } from '@/components/typography';

import artwork from '../board-artwork.json';
import type { DefendTheAttackRoom } from '../types';
import { BoardLegend } from './board-legend';
import { DefendTheAttackMatch } from './match/defend-the-attack-match';

export function DefendTheAttackBoard({ roomId, room }: { roomId: string; room: DefendTheAttackRoom }) {
  const t = useTranslations('Catalog.games.territorial-conquest');
  const legend = (
    <div className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 group-data-[board-expanded]/board:block'>
      <BoardLegend />
      <PageTitle className='max-w-24 text-end text-sm sm:max-w-none sm:text-xl group-data-[board-expanded]/board:sr-only'>
        {t('title')}
      </PageTitle>
    </div>
  );

  return (
    <DefendTheAttackMatch key={room.activeMatchId} roomId={roomId} room={room} artwork={artwork} legend={legend} />
  );
}
