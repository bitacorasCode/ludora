import './board-dice-roll.css';

import { DIE_SIDES, type MatchAttackResult, MIN_DIE_VALUE } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type CSSProperties, useEffect, useState } from 'react';

import { ATTACK_ROLL_DURATION_MS } from '../../../hooks/use-attack-feedback';
import { MatchDie } from '../match-die';

const FACE_CHANGE_INTERVAL_MS = 160;
const rollStyle = { '--roll-duration': `${ATTACK_ROLL_DURATION_MS}ms` } as CSSProperties;

type BoardDiceRollProps = {
  attack: MatchAttackResult;
  isRolling: boolean;
  playerColors: Readonly<Record<string, string>>;
};

export function BoardDiceRoll({ attack, isRolling, playerColors }: BoardDiceRollProps) {
  const t = useTranslations('DefendTheAttack.combat');
  const [frame, setFrame] = useState(0);
  const diceColumns = Math.max(attack.attacker.dice.length, attack.defender.dice.length);
  const diceGridStyle = { gridTemplateColumns: `repeat(${diceColumns}, var(--die-width))` };
  const sides = [
    { role: t('attacker'), side: attack.attacker },
    { role: t('defender'), side: attack.defender },
  ];

  useEffect(() => {
    if (!isRolling || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => setFrame((current) => current + 1), FACE_CHANGE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isRolling]);

  return (
    <div role='group' aria-label={t('resultTitle')} aria-busy={isRolling}
      className='w-full max-w-md space-y-1.5 text-[#17272d] [text-shadow:0_1px_2px_#f7f5f0,0_0_4px_#f7f5f0]'
      style={rollStyle}>
      <span role='status' className='sr-only'>
        {!isRolling && sides.map(({ role, side }) =>
          `${t('diceLabel', { role })}: ${side.dice.join(', ')}. ${t('losses', { count: side.losses })}.`,
        ).join(' ')}
      </span>
      {sides.map(({ role, side }) => (
        <div key={side.memberId} className='grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2'>
          <span className='justify-self-end text-xs font-semibold'>{role}</span>
          <ol aria-hidden={isRolling || undefined} aria-label={t('diceLabel', { role })}
            className='grid gap-1.5 [--die-width:2rem] sm:[--die-width:2.5rem]' style={diceGridStyle}>
            {side.dice.map((value, index) => (
              <li key={index} data-board-die-rolling={isRolling || undefined}>
                <MatchDie value={isRolling ? (value + index + frame) % DIE_SIDES + MIN_DIE_VALUE : value}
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
