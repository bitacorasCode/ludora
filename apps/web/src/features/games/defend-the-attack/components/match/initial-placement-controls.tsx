import { Add01Icon, MinusSignIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

type InitialPlacementControlsProps = {
  territoryId: DefendTheAttackTerritoryId | null;
  addedArmies: number;
  total: number;
  remaining: number;
  isSubmitting: boolean;
  addArmy: () => void;
  removeArmy: () => void;
  confirm: () => void;
};

export function InitialPlacementControls({
  territoryId, addedArmies, total, remaining, isSubmitting, addArmy, removeArmy, confirm,
}: InitialPlacementControlsProps) {
  const t = useTranslations('DefendTheAttack');
  const territory = territoryId ? t(`territories.${territoryId}`).replaceAll('\n', ' ') : t('reinforcements.chooseTerritory');

  return (
    <div aria-busy={isSubmitting} className='grid w-72 min-w-0 max-w-[calc(100dvw-2rem)] gap-2 rounded-xl border border-border bg-card p-2 text-card-foreground sm:flex sm:w-md sm:items-center sm:gap-3'>
      <div className='min-w-0 px-1 text-center sm:flex-1 sm:text-start'>
        <p className='truncate text-sm font-semibold' title={territory}>{territory}</p>
        <p role='status' className='text-xs text-muted-foreground'>{t('reinforcements.remaining', { remaining, total })}</p>
      </div>
      <div className='flex shrink-0 items-center justify-center gap-1.5'>
        <Button type='button' variant='outline' size='icon-lg' aria-label={t('reinforcements.remove')}
          disabled={!territoryId || addedArmies === 0 || isSubmitting} onClick={removeArmy}>
          <HugeiconsIcon icon={MinusSignIcon} aria-hidden='true' />
        </Button>
        <output aria-label={t('reinforcements.added')} className='min-w-5 text-center text-sm font-semibold tabular-nums'>
          {addedArmies}
        </output>
        <Button type='button' variant='outline' size='icon-lg' aria-label={t('reinforcements.add')}
          disabled={!territoryId || remaining === 0 || isSubmitting} onClick={addArmy}>
          <HugeiconsIcon icon={Add01Icon} aria-hidden='true' />
        </Button>
        <Button type='button' size='lg' className='min-w-28' disabled={remaining !== 0 || isSubmitting} onClick={confirm}>
          {t(isSubmitting ? 'reinforcements.confirming' : 'reinforcements.confirm')}
        </Button>
      </div>
    </div>
  );
}
