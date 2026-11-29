'use client';

import { INITIAL_TERRITORY_ARMIES, MATCH_MISSION_KIND, type MatchMission } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog, ContentDialogClose } from '@/components/overlays';
import { Button } from '@/components/ui';

type MatchMissionNoticeProps = {
  mission: MatchMission;
  showInitially: boolean;
};

export function MatchMissionNotice({ mission, showInitially }: MatchMissionNoticeProps) {
  const t = useTranslations('DefendTheAttack.missions');
  const continents = useTranslations('DefendTheAttack.continents');
  const colors = useTranslations('DefendTheAttack.opening.colors');
  const actions = useTranslations('Common.actions');
  const [open, setOpen] = useState(showInitially);

  function getObjective() {
    switch (mission.kind) {
      case MATCH_MISSION_KIND.continents: {
        const [first, second] = mission.continents;

        return t(mission.needsThirdContinent ? 'continentsWithThird' : 'continents', {
          first: continents(first),
          second: continents(second),
        });
      }
      case MATCH_MISSION_KIND.elimination:
        return t('elimination', { color: colors(mission.targetColor) });
      case MATCH_MISSION_KIND.territories:
        return mission.minimumArmies === INITIAL_TERRITORY_ARMIES
          ? t('territories', { count: mission.count })
          : t('reinforcedTerritories', { count: mission.count, armies: mission.minimumArmies });
    }
  }

  const fallback = mission.kind === MATCH_MISSION_KIND.elimination
    ? t('fallback', { count: mission.fallbackTerritoryCount })
    : null;
  const trigger = <Button type='button' variant='secondary' size='sm'>{t('title')}</Button>;

  return (
    <ContentDialog open={open} onOpenChange={setOpen} title={t('title')} description={getObjective()}
      trigger={trigger} className='max-w-sm gap-4'>
      {fallback && <p className='text-sm text-muted-foreground'>{fallback}</p>}
      <ContentDialogClose asChild>
        <Button type='button' className='justify-self-end'>{actions('close')}</Button>
      </ContentDialogClose>
    </ContentDialog>
  );
}
