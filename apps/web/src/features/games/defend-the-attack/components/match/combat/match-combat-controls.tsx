import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

type MatchCombatControlsProps = {
  isCombatTurn: boolean;
  isSubmitting: boolean;
  hasAttackResult: boolean;
  onEndTurn: () => void;
  onViewLastAttack: () => void;
};

export function MatchCombatControls({
  isCombatTurn, isSubmitting, hasAttackResult, onEndTurn, onViewLastAttack,
}: MatchCombatControlsProps) {
  const t = useTranslations('DefendTheAttack.combat');

  if (!isCombatTurn && !hasAttackResult) return null;

  return (
    <div className='flex flex-wrap justify-center gap-2'>
      {hasAttackResult && (
        <Button type='button' variant='secondary' onClick={onViewLastAttack} disabled={isSubmitting}>
          {t('lastAttack')}
        </Button>
      )}
      {isCombatTurn && (
        <Button type='button' onClick={onEndTurn} disabled={isSubmitting}>
          {t('endTurn')}
        </Button>
      )}
    </div>
  );
}
