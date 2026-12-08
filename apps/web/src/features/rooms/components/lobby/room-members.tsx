import { useTranslations } from 'next-intl';

import { BodyText, SectionTitle } from '@/components/typography';
import { Card, CardContent, CardHeader } from '@/components/ui';

import { useMemberName } from '../../hooks/use-member-name';
import type { RoomRoster } from '../../schema';
import { KickRoomMemberButton } from './host/kick-room-member-button';

type RoomMembersProps = {
  roster: RoomRoster;
  isPending: boolean;
  onRemoveMember?: (memberId: string) => void;
};

export function RoomMembers({ roster: { capacity, members }, isPending, onRemoveMember }: RoomMembersProps) {
  const t = useTranslations('Rooms.members');
  const memberName = useMemberName();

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
          {members.map((member) => {
            const displayName = memberName(member);

            return (
              <li
                key={member.id}
                className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0'
              >
                <div className='min-w-0'>
                  <span className='wrap-break-word font-medium'>{displayName}</span>
                  {!member.isConnected && (
                    <span className='block text-sm text-muted-foreground'>{t('offline')}</span>
                  )}
                </div>
                {member.isHost && <span className='text-muted-foreground'>{t('host')}</span>}
                {onRemoveMember && !member.isHost && (
                  <KickRoomMemberButton
                    member={member}
                    displayName={displayName}
                    disabled={isPending}
                    onRemove={onRemoveMember}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
