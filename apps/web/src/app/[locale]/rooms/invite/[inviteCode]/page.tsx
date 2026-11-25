import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { RoomInvitation } from '@/features/rooms/components/invitation/room-invitation';
import { roomInviteCodeSchema } from '@/features/rooms/schema';

type RoomInvitePageProps = Pick<PageProps<'/[locale]/rooms/invite/[inviteCode]'>, 'params'>;

export async function generateMetadata({ params }: RoomInvitePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Rooms.invite' });

  return {
    title: t('title'),
    referrer: 'no-referrer',
    robots: { index: false, follow: false },
  };
}

export default function RoomInvitePage({ params }: RoomInvitePageProps) {
  const invitation = params.then(({ locale, inviteCode }) => {
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!code.success) notFound();

    return <RoomInvitation locale={locale} inviteCode={code.data} />;
  });

  return <Suspense>{invitation}</Suspense>;
}
