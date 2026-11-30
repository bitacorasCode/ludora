import { getTranslations } from 'next-intl/server';

import { Caption, SectionTitle } from '@/components/typography';
import { Button } from '@/components/ui';
import { APP_ROUTES, getRoomMatchPath } from '@/config/routes';
import { Link } from '@/i18n/navigation';

import { getActiveRooms } from '../server/rooms-api';

export async function ActiveRooms() {
  const rooms = await getActiveRooms();
  if (!rooms.length) return null;

  const [t, games] = await Promise.all([getTranslations('Rooms.resume'), getTranslations('Catalog.games')]);
  const orderedRooms = rooms.toSorted((a, b) => Number(Boolean(b.activeMatchId)) - Number(Boolean(a.activeMatchId)));

  return (
    <section aria-labelledby='active-rooms-title' className='grid gap-3'>
      <SectionTitle id='active-rooms-title' className='text-lg'>{t('title')}</SectionTitle>
      <ul role='list' className='divide-y rounded-xl border bg-card px-4'>
        {orderedRooms.map(({ id, activeMatchId, selectedGameId, capacity, hostNickname, memberCount }) => {
          const href = activeMatchId ? getRoomMatchPath(id, activeMatchId) : `${APP_ROUTES.rooms}/${id}`;

          return (
            <li key={id} className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3'>
              <div className='min-w-0'>
                <p className='truncate font-medium'>
                  {selectedGameId ? games(`${selectedGameId}.title`) : t('privateRoom')}
                </p>
                <Caption>{t('roomDetails', { host: hostNickname, count: memberCount, capacity })}</Caption>
              </div>
              <Button asChild size='sm' variant={activeMatchId ? 'default' : 'outline'}>
                <Link href={href}>{t(activeMatchId ? 'continueMatch' : 'returnToRoom')}</Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
