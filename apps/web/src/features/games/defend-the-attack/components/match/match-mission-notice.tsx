'use client';

import { DEFEND_THE_ATTACK_MISSION_KIND, type DefendTheAttackMission } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog, ContentDialogClose } from '@/components/overlays';
import { Button } from '@/components/ui';

import { useMatchMissionText } from '../../hooks/use-match-mission-text';
import type { MatchSeatPlayer } from './match-seat';

type MatchMissionNoticeProps = {
  assignedMission: DefendTheAttackMission;
  currentMission: DefendTheAttackMission;
  players: readonly MatchSeatPlayer[];
  showInitially: boolean;
};

export function MatchMissionNotice({ assignedMission, currentMission, players, showInitially }: MatchMissionNoticeProps) {
  const t = useTranslations('DefendTheAttack.missions');
  const describeMission = useMatchMissionText(players);
  const actions = useTranslations('Common.actions');
  const [open, setOpen] = useState(showInitially);

  const fallback = assignedMission.kind === DEFEND_THE_ATTACK_MISSION_KIND.elimination
    ? t('fallback', { count: assignedMission.fallbackTerritoryCount })
    : null;
  const showOriginal = fallback !== null && currentMission.kind !== DEFEND_THE_ATTACK_MISSION_KIND.elimination;
  const objective = (
    <span className='block space-y-1'>
      <span className='block font-medium'>{t('currentObjective')}</span>
      <span aria-live='polite' className='block text-lg font-semibold leading-snug wrap-anywhere text-foreground'>
        {describeMission(currentMission)}
      </span>
    </span>
  );
  const trigger = <Button type='button' variant='secondary' size='sm'>{t('title')}</Button>;

  return (
    <ContentDialog open={open} onOpenChange={setOpen} title={t('title')} description={objective}
      trigger={trigger} className='max-w-sm gap-4'>
      {showOriginal && (
        <p className='wrap-anywhere text-sm text-muted-foreground'>
          <span className='block font-medium'>{t('originalObjective')}</span>
          <span className='block'>{describeMission(assignedMission)}</span>
        </p>
      )}
      {fallback && <p className='text-sm text-muted-foreground'>{fallback}</p>}
      <ContentDialogClose asChild>
        <Button type='button' className='justify-self-end'>{actions('close')}</Button>
      </ContentDialogClose>
    </ContentDialog>
  );
}
