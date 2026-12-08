import { useTranslations } from 'next-intl';

import { MatchTurnAction } from './match-turn-action';

type MatchEndTurnButtonProps = {
  movedArmies: boolean;
  isMovementPhase: boolean;
  conqueredTerritory: boolean;
  isSubmitting: boolean;
  isEndingTurn: boolean;
  onFinish: () => void;
};

export function MatchEndTurnButton({
  movedArmies, isMovementPhase, conqueredTerritory, isSubmitting, isEndingTurn, onFinish,
}: MatchEndTurnButtonProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const warnings = [
    ...(!movedArmies ? [t('endTurnWithoutMovement')] : []),
    ...(!isMovementPhase && !conqueredTerritory ? [t('endTurnWithoutConquest')] : []),
  ];

  const confirm = warnings.length
    ? { title: t('endTurnConfirmTitle'), description: warnings.join(' '), actionLabel: t('endTurn') }
    : undefined;

  return (
    <MatchTurnAction
      className='pointer-events-auto group-data-[board-expanded]/board:max-sm:h-auto group-data-[board-expanded]/board:max-sm:min-h-9 group-data-[board-expanded]/board:max-sm:max-w-full group-data-[board-expanded]/board:max-sm:whitespace-normal'
      label={t('endTurn')} isPending={isEndingTurn} pendingLabel={t('movementSaving')}
      confirm={confirm} disabled={isSubmitting} onAction={onFinish} />
  );
}
