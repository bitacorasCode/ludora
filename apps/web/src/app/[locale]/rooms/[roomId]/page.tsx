import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { RoomScreen } from './_components/room-screen';

type RoomPageProps = Pick<PageProps<'/[locale]/rooms/[roomId]'>, 'params'>;

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Rooms' });

  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { locale, roomId } = await params;

  return <RoomScreen roomId={roomId} locale={locale} />;
}
