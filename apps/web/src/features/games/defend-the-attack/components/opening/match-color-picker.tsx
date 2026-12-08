import { DEFEND_THE_ATTACK_COLORS, type DefendTheAttackColor } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

const palette = Object.keys(DEFEND_THE_ATTACK_COLORS) as DefendTheAttackColor[];

type MatchColorPickerProps = {
  claimedColors: ReadonlySet<DefendTheAttackColor>;
  isSubmitting: boolean;
  onChoose: (color: DefendTheAttackColor) => void;
};

export function MatchColorPicker({ claimedColors, isSubmitting, onChoose }: MatchColorPickerProps) {
  const t = useTranslations('DefendTheAttack.opening');

  return (
    <div aria-busy={isSubmitting} aria-label={t('chooseColor')} role='group'
      className={cn(
        'grid grid-cols-2 gap-1.5 min-[23.5rem]:grid-cols-3 md:grid-cols-6',
        'group-data-[board-expanded]/board:rounded-xl group-data-[board-expanded]/board:bg-card group-data-[board-expanded]/board:p-1.5',
        'sm:group-data-[board-expanded]/board:flex sm:group-data-[board-expanded]/board:flex-wrap sm:group-data-[board-expanded]/board:justify-center',
      )}>
      {palette.map((color) => {
        const name = t(`colors.${color}`);
        const taken = claimedColors.has(color);

        return (
          <Button key={color} type='button' variant='outline'
            aria-label={taken ? t('colorTaken', { color: name }) : name}
            disabled={taken || isSubmitting} onClick={() => onChoose(color)}
            className={cn('h-auto min-h-11 justify-start gap-1.5 px-2', taken && 'line-through')}>
            <span aria-hidden='true' className='size-4 shrink-0 rounded-full border border-black/25'
              style={{ backgroundColor: DEFEND_THE_ATTACK_COLORS[color] }} />
            {name}
          </Button>
        );
      })}
    </div>
  );
}
