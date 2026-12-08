import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

const DIE_PIPS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DIE_GRID = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

type MatchDieProps = {
  value: number;
  compact?: boolean;
  className?: string;
  borderColor?: string | null;
};

export function MatchDie({ value, compact = false, className, borderColor }: MatchDieProps) {
  const t = useTranslations('DefendTheAttack.opening');

  return (
    <div role='img' aria-label={t('dieResult', { value })}
      className={cn('grid grid-cols-3 grid-rows-3 place-items-center border border-defend-board-die-border bg-defend-board-paper shadow-sm',
        compact ? 'size-6 rounded-md p-0.5' : 'size-10 rounded-lg p-1.5', className)}
      style={borderColor ? { borderColor } : undefined}>
      {DIE_GRID.map((cell) => (
        <span key={cell} className={DIE_PIPS[value].includes(cell)
          ? cn('rounded-full bg-defend-board-ink', compact ? 'size-1' : 'size-1.5')
          : undefined} />
      ))}
    </div>
  );
}
