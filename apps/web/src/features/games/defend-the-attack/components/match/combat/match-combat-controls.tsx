import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

type MatchCombatControlsProps = {
  isExpanded: boolean;
  isCombatTurn: boolean;
  isSubmitting: boolean;
  hasAttackResult: boolean;
  onBeginMovement: () => void;
  onViewLastAttack: () => void;
};

export function MatchCombatControls({
  isExpanded, isCombatTurn, isSubmitting, hasAttackResult, onBeginMovement, onViewLastAttack,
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
        <Button type='button' variant={isExpanded ? 'default' : 'outline'} onClick={onBeginMovement} disabled={isSubmitting}>
          {t('movementStart')}
        </Button>
      )}
    </div>
  );
}
