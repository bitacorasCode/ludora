import type { AttackResult } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { useTerritoryName } from '../../hooks/board/use-territory-name';
import { AnimatedMatchDie } from '../dice/animated-match-die';

type BoardDiceRollProps = {
  attack: AttackResult;
  isRolling: boolean;
  playerColors: Readonly<Record<string, string>>;
};

export function BoardDiceRoll({ attack, isRolling, playerColors }: BoardDiceRollProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const territoryName = useTerritoryName();
  const diceColumns = Math.max(attack.attacker.dice.length, attack.defender.dice.length);
  const diceGridStyle = { gridTemplateColumns: `repeat(${diceColumns}, var(--die-width))` };
  const sides = [
    { role: t('attacker'), side: attack.attacker },
    { role: t('defender'), side: attack.defender },
  ];
  const conquest = attack.conquered
    ? t('conquered', { territory: territoryName(attack.toTerritoryId) })
    : '';
  const announcement = isRolling ? '' : [
    ...sides.map(({ role, side }) =>
      `${t('diceLabel', { role })}: ${side.dice.join(', ')}. ${t('losses', { count: side.losses })}.`),
    conquest,
  ].join(' ');

  return (
    <div role='group' aria-label={t('resultTitle')} aria-busy={isRolling}
      className='w-full max-w-md space-y-1.5 text-defend-board-ink defend-board-halo'>
      <span role='status' className='sr-only'>{announcement}</span>
      {sides.map(({ role, side }) => (
        <div key={side.memberId} className='grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2'>
          <span className='justify-self-end text-xs font-semibold'>{role}</span>
          <ol aria-hidden={isRolling || undefined} aria-label={t('diceLabel', { role })}
            className='grid gap-1.5 [--die-width:2rem] sm:[--die-width:2.5rem]' style={diceGridStyle}>
            {side.dice.map((value, index) => (
              <li key={index}>
                <AnimatedMatchDie value={value} isRolling={isRolling} faceOffset={index}
                  borderColor={playerColors[side.memberId]} className='size-8 rounded-md border-2 p-1 shadow-md sm:size-10 sm:rounded-lg sm:p-1.5' />
              </li>
            ))}
          </ol>
          <span className='text-xs leading-tight font-semibold'>{!isRolling && t('losses', { count: side.losses })}</span>
        </div>
      ))}
    </div>
  );
}
