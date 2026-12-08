'use client';

import { useTranslations } from 'next-intl';

import { ActionButton } from '@/components/buttons';
import { ContentDialog } from '@/components/overlays';
import { Button } from '@/components/ui';

import { useTerritoryName } from '../../hooks/board/use-territory-name';
import type { AttackPreview } from '../../hooks/turn/use-match-attack';
import type { MatchSeatPlayer } from '../match/match-seat';
import { findPlayer } from '../match/match-seats';
import { PlayerColorDot } from '../match/player-color-dot';

type MatchAttackDialogProps = {
  attack: AttackPreview;
  players: MatchSeatPlayer[];
  isSubmitting: boolean;
  isAttacking: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  onCloseAutoFocus?: (event: Event) => void;
};

export function MatchAttackDialog({
  attack, players, isSubmitting, isAttacking, onConfirm, onDismiss, onCloseAutoFocus,
}: MatchAttackDialogProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const territoryName = useTerritoryName();
  const actions = useTranslations('Common.actions');

  const attacker = findPlayer(players, attack.attacker.memberId);
  const defender = findPlayer(players, attack.defender.memberId);
  const sides = [
    { label: t('attacker'), territory: territoryName(attack.fromTerritoryId), player: attacker, side: attack.attacker },
    { label: t('defender'), territory: territoryName(attack.toTerritoryId), player: defender, side: attack.defender },
  ];

  return (
    <ContentDialog
      open
      onOpenChange={onDismiss}
      onCloseAutoFocus={onCloseAutoFocus}
      title={t('confirmTitle')}
      description={t('confirmDescription')}
      className='gap-4 p-4 sm:p-6'
    >
      <div className='divide-y overflow-hidden rounded-lg border'>
        {sides.map(({ label, territory, player, side }) => (
          <div key={side.memberId} className='grid gap-2 p-3 min-[360px]:grid-cols-[minmax(0,1fr)_auto] min-[360px]:items-center'>
            <div className='min-w-0 space-y-1'>
              <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                <PlayerColorDot color={player?.color} />
                <span className='min-w-0 wrap-break-word'>{t('sideLabel', { role: label, name: player?.name ?? '' })}</span>
              </div>
              <p className='text-sm font-semibold'>{territory}</p>
            </div>
            <div className='tabular-nums min-[360px]:text-right'>
              <p className='text-sm font-medium'>{t('armyCount', { count: side.diceCount })}</p>
              <p className='text-xs text-muted-foreground'>{t('diceCount', { count: side.diceCount })}</p>
            </div>
          </div>
        ))}
      </div>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onDismiss} disabled={isSubmitting}>
          {actions('cancel')}
        </Button>
        <ActionButton isPending={isAttacking} pendingText={t('rolling')} disabled={isSubmitting} onClick={onConfirm}>
          {t('confirm')}
        </ActionButton>
      </div>
    </ContentDialog>
  );
}
