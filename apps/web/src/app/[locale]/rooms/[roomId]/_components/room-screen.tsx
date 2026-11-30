import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { notFound } from 'next/navigation';

import { SessionBoundary } from '@/components/auth';
import { APP_ROUTES, getRoomMatchPath } from '@/config/routes';
import { RoomLoading } from '@/features/rooms/components/lobby/room-loading';
import { RoomPageContent } from '@/features/rooms/components/lobby/room-page-content';
import { RoomMatchPageContent } from '@/features/rooms/components/match/room-match-page-content';
import { RoomClosureContent } from '@/features/rooms/components/room-closure-content';
import { roomIdSchema, roomMatchSchema } from '@/features/rooms/schema';
import { getRoom } from '@/features/rooms/server/rooms-api';
import { redirect } from '@/i18n/navigation';
import { resolveLocale } from '@/i18n/resolve-locale';
import { type ActionError, isAuthenticationError, OPERATION_STATUS } from '@/lib/actions';
import { HTTP_STATUS } from '@/lib/api';
import { getRefreshToken } from '@/lib/session';

import { SessionRecovery } from '../../../_components/auth/session-recovery';

type RoomScreenProps = { roomId: string; locale: string; matchId?: string };

export async function RoomScreen({ roomId, locale, matchId }: RoomScreenProps) {
  const parsedId = roomIdSchema.safeParse(roomId);

  if (!parsedId.success) notFound();
  if (matchId !== undefined && !roomMatchSchema.safeParse({ matchId }).success) notFound();

  const result = await getRoom(parsedId.data, { matchId });

  if (result.status === OPERATION_STATUS.error) return handleRoomAccessError(result.error, locale, matchId);

  const room = result.data;
  const { activeMatchId, match } = room;

  if (matchId && (matchId.toLowerCase() !== activeMatchId || !match)) notFound();
  if (matchId && activeMatchId && match) {
    return (
      <SessionBoundary>
        <RoomMatchPageContent roomId={parsedId.data} room={{ ...room, activeMatchId, match }} />
      </SessionBoundary>
    );
  }
  if (activeMatchId) return redirect({ href: getRoomMatchPath(parsedId.data, activeMatchId), locale });

  return <RoomPageContent roomId={parsedId.data} room={room} locale={resolveLocale(locale)} />;
}

async function handleRoomAccessError(error: ActionError, locale: string, matchId?: string) {
  if (error.errorCode === ROOM_ERROR_CODES.matchFinished) return <RoomClosureContent kind='matchFinished' />;
  if (error.errorCode === ROOM_ERROR_CODES.inactive) {
    return <RoomClosureContent kind={matchId ? 'inactiveMatch' : 'inactiveRoom'} />;
  }
  if (error.errorCode === ROOM_ERROR_CODES.closed) return <RoomClosureContent kind='roomClosed' />;
  if (error.statusCode === HTTP_STATUS.notFound || error.errorCode === ROOM_ERROR_CODES.playerRemoved) notFound();
  if (!isAuthenticationError(error)) throw new Error('Unable to load the room.');
  if (!await getRefreshToken()) return redirect({ href: APP_ROUTES.login, locale });

  return <SessionRecovery fallback={matchId ? null : <RoomLoading />} />;
}
