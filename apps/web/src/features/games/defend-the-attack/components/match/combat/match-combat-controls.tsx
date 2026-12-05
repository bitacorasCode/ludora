import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

import { MatchTurnAction } from './match-turn-action';

type MatchCombatControlsProps = {
  isExpanded: boolean;
  isCombatTurn: boolean;
  isSubmitting: boolean;
  hasAttackResult: boolean;
  conqueredTerritory: boolean;
  onBeginMovement: () => void;
  onViewLastAttack: () => void;
};

export function MatchCombatControls({
  isExpanded, isCombatTurn, isSubmitting, hasAttackResult, conqueredTerritory, onBeginMovement, onViewLastAttack,
}: MatchCombatControlsProps) {
  const t = useTranslations('DefendTheAttack.combat');

  if (!isCombatTurn && !hasAttackResult) return null;

  const movementLabel = t('movementStart');
  const confirmMovement = conqueredTerritory ? undefined : {
    title: t('movementConfirmTitle'), description: t('endTurnWithoutConquest'), actionLabel: movementLabel,
  };

  return (
    <div className='flex flex-wrap justify-center gap-2'>
      {hasAttackResult && (
        <Button type='button' variant='secondary' onClick={onViewLastAttack} disabled={isSubmitting}>
          {t('lastAttack')}
        </Button>
      )}
      {isCombatTurn && (
        <MatchTurnAction variant={isExpanded ? 'default' : 'outline'} label={movementLabel}
          confirm={confirmMovement} disabled={isSubmitting} onAction={onBeginMovement} />
      )}
    </div>
  );
}
