'use client';

import { useTranslations } from 'next-intl';

import { BodyText, SectionTitle } from '@/components/typography';
import { Card, CardContent, CardHeader } from '@/components/ui';

import { useRoomRoster } from '../../hooks/use-room-roster';
import type { RoomRoster } from '../../schema';

type RoomMembersProps = {
  roomId: string;
  initialRoster: RoomRoster;
};

export function RoomMembers({ roomId, initialRoster }: RoomMembersProps) {
  const t = useTranslations('Rooms.members');
  const { capacity, members } = useRoomRoster(roomId, initialRoster);

  return (
    <Card>
      <CardHeader className='flex flex-wrap items-baseline justify-between gap-x-4'>
        <SectionTitle>{t('title')}</SectionTitle>
        <BodyText role='status' className='tabular-nums'>
          {t('count', { occupied: members.length, capacity })}
        </BodyText>
      </CardHeader>
      <CardContent>
        <ul className='divide-y divide-border'>
          {members.map((member) => (
            <li
              key={member.id}
              className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0'
            >
              <span className='min-w-0 wrap-break-word font-medium'>
                {member.name ?? t('guest')}
              </span>
              {member.isHost && <span className='text-muted-foreground'>{t('host')}</span>}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
