import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { RoomScreen } from '../../_components/room-screen';

type RoomMatchPageProps = Pick<PageProps<'/[locale]/rooms/[roomId]/match/[matchId]'>, 'params'>;

export async function generateMetadata({ params }: RoomMatchPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Rooms.match' });

  return { title: t('title'), robots: { index: false, follow: false } };
}

export default function RoomMatchPage({ params }: RoomMatchPageProps) {
  const screen = params.then(({ locale, roomId, matchId }) => (
    <RoomScreen roomId={roomId} matchId={matchId} locale={locale} />
  ));

  return <Suspense>{screen}</Suspense>;
}
