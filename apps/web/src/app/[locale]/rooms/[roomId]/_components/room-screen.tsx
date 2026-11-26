import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { notFound } from 'next/navigation';

import { APP_ROUTES } from '@/config/routes';
import { RoomLoading } from '@/features/rooms/components/lobby/room-loading';
import { RoomPageContent } from '@/features/rooms/components/lobby/room-page-content';
import { roomIdSchema } from '@/features/rooms/schema';
import { getRoom } from '@/features/rooms/server/rooms-api';
import { redirect } from '@/i18n/navigation';
import { resolveLocale } from '@/i18n/resolve-locale';
import { isAuthenticationError, OPERATION_STATUS } from '@/lib/actions';
import { HTTP_STATUS } from '@/lib/api';
import { getRefreshToken } from '@/lib/session';

import { SessionRecovery } from '../../../_components/auth/session-recovery';

export async function RoomScreen({ roomId, locale }: { roomId: string; locale: string }) {
  const parsedId = roomIdSchema.safeParse(roomId);

  if (!parsedId.success) notFound();

  const result = await getRoom(parsedId.data);

  if (result.status === OPERATION_STATUS.success) {
    return <RoomPageContent roomId={parsedId.data} room={result.data} locale={resolveLocale(locale)} />;
  }

  const { error } = result;

  if (error.statusCode === HTTP_STATUS.notFound || error.errorCode === ROOM_ERROR_CODES.playerRemoved) notFound();
  if (!isAuthenticationError(error)) throw new Error('Unable to load the room.');
  if (!await getRefreshToken()) return redirect({ href: APP_ROUTES.login, locale });

  return <SessionRecovery fallback={<RoomLoading />} />;
}
