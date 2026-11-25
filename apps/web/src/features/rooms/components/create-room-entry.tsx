import { getTranslations } from 'next-intl/server';

import { SessionBoundary } from '@/components/auth';
import { Button } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { hasSessionCookie } from '@/lib/session';

import { CreateRoomButton } from './create-room-button';

export async function CreateRoomEntry() {
  if (await hasSessionCookie()) {
    return (
      <SessionBoundary>
        <CreateRoomButton />
      </SessionBoundary>
    );
  }

  const t = await getTranslations('Rooms.create');

  return (
    <Button asChild size='lg' className='min-h-11 self-start sm:self-center'>
      <Link href={APP_ROUTES.login}>{t('signIn')}</Link>
    </Button>
  );
}
