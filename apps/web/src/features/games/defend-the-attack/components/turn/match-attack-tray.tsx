import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import type { AttackResult } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useTerritoryName } from '../../hooks/board/use-territory-name';
import { MatchDie } from '../dice/match-die';
import type { MatchSeatPlayer } from '../match/match-seat';
import { findPlayer } from '../match/match-seats';
import { PlayerColorDot } from '../match/player-color-dot';

type MatchAttackTrayProps = {
  attack: AttackResult | null;
  memberId: string;
  players: MatchSeatPlayer[];
  onDismiss: () => void;
};

export function MatchAttackTray({ attack, memberId, players, onDismiss }: MatchAttackTrayProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const territoryName = useTerritoryName();
  const actions = useTranslations('Common.actions');
  const attacker = findPlayer(players, attack?.attacker.memberId);
  const defender = findPlayer(players, attack?.defender.memberId);
  const target = attack ? territoryName(attack.toTerritoryId) : '';
  const summary = attack && t(memberId === attack.defender.memberId ? 'defenderSummary' : 'attackSummary', {
    name: attacker?.name ?? '',
    territory: target,
  });
  const conquest = attack?.conquered ? t('conquered', { territory: target }) : null;
  const sides = attack ? [
    { role: t('attacker'), player: attacker, side: attack.attacker },
    { role: t('defender'), player: defender, side: attack.defender },
  ] : [];

  return (
    <>
      <p role='status' className='sr-only'>
        {summary} {sides.map(({ role, side }) => `${role}. ${t('losses', { count: side.losses })}.`).join(' ')} {conquest}
      </p>
      {attack && (
        <section key={attack.revision} aria-label={t('resultTitle')}
          className={cn(
            'w-full max-w-72 rounded-xl border bg-card px-3 pt-2 pb-3 text-card-foreground shadow-lg lg:max-w-xs',
            'short-landscape:group-data-[board-expanded]/board:pointer-events-auto short-landscape:group-data-[board-expanded]/board:max-h-[28dvh]',
            'short-landscape:group-data-[board-expanded]/board:max-w-(--attack-review-width) short-landscape:group-data-[board-expanded]/board:overflow-y-auto',
            'short-landscape:group-data-[board-expanded]/board:overscroll-contain',
            'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200',
          )}>
          <div className='flex items-start gap-2'>
            <p className='min-w-0 flex-1 self-center text-sm font-semibold'>{summary}</p>
            <Button type='button' variant='ghost' size='icon-sm' className='pointer-events-auto -me-1 shrink-0'
              aria-label={actions('close')} onClick={onDismiss}>
              <HugeiconsIcon icon={Cancel01Icon} aria-hidden='true' />
            </Button>
          </div>
          <div className='mt-1 divide-y'>
            {sides.map(({ role, player, side }) => (
              <div key={side.memberId} className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5'>
                <div className='min-w-0'>
                  <p className='flex items-center gap-1.5 text-xs font-medium'>
                    <PlayerColorDot color={player?.color} />
                    <span className='truncate' title={player?.name}>{t('sideLabel', { role, name: player?.name ?? '' })}</span>
                  </p>
                  <p className='ps-4 text-xs text-muted-foreground'>{t('losses', { count: side.losses })}</p>
                </div>
                <ol className='grid grid-cols-[repeat(3,1.5rem)] gap-1' aria-label={t('diceLabel', { role })}>
                  {side.dice.map((value, index) => <li key={index}><MatchDie value={value} compact /></li>)}
                </ol>
              </div>
            ))}
          </div>
          {conquest && <p className='border-t pt-1.5 text-xs font-medium text-primary'>{conquest}</p>}
        </section>
      )}
    </>
  );
}
