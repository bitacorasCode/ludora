import { Cancel01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import type { MatchAttackResult } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { MatchDie } from '../match-die';
import type { MatchSeatPlayer } from '../match-seat';

type MatchAttackTrayProps = {
  attack: MatchAttackResult | null;
  memberId: string;
  players: MatchSeatPlayer[];
  isExpanded: boolean;
  className: string;
  onDismiss: () => void;
};

export function MatchAttackTray({ attack, memberId, players, isExpanded, className, onDismiss }: MatchAttackTrayProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const territories = useTranslations('DefendTheAttack.territories');
  const actions = useTranslations('Common.actions');
  const attacker = players.find((player) => player.memberId === attack?.attacker.memberId);
  const defender = players.find((player) => player.memberId === attack?.defender.memberId);
  const target = attack ? territories(attack.toTerritoryId).replaceAll('\n', ' ') : '';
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
            'pointer-events-none z-10 col-span-full w-[calc(100%-1rem)] max-w-xs justify-self-center rounded-xl border bg-card px-3 pt-2 pb-3 text-card-foreground shadow-lg',
            'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200',
            'lg:col-span-1 lg:col-start-2 lg:mb-12 lg:ms-2 lg:self-end lg:justify-self-start',
            isExpanded && 'self-start max-lg:landscape:ms-2 max-lg:landscape:justify-self-start',
            className,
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
                    <span aria-hidden='true' className='size-2.5 shrink-0 rounded-full border border-foreground/20'
                      style={{ backgroundColor: player?.color ?? undefined }} />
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
