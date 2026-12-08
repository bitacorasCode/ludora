import type { TerritoryCardSymbol } from '@ludora/contracts/games/defend-the-attack';

import { CARD_PAPER_CLASSES } from '@/features/games/cards/card-styles';
import { cn } from '@/lib/utils';

import { TerritoryCardOutline } from './territory-card-outline';

const SYMBOL_PATHS = {
  circle: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z',
  square: 'M5 5h14v14H5Z',
  triangle: 'M12 4 21 20H3Z',
} satisfies Record<TerritoryCardSymbol, string>;

type TerritoryCardFaceProps = {
  name: string;
  label: string;
  symbols: readonly TerritoryCardSymbol[];
  outline?: { path: string; fill: string };
};

export function TerritoryCardFace({ name, label, symbols, outline }: TerritoryCardFaceProps) {
  return (
    <div role='img' aria-label={label} className={cn(
      CARD_PAPER_CLASSES,
      'grid aspect-[5/7] min-w-0 justify-items-center gap-2.5 rounded-xl p-3 text-neutral-900',
      outline ? 'grid-rows-[auto_minmax(0,1fr)_auto]' : 'grid-rows-[auto_minmax(0,1fr)]',
    )}>
      <span className='wrap-break-word w-full text-center font-heading text-sm leading-tight font-semibold'>{name}</span>
      {outline && <TerritoryCardOutline path={outline.path} fill={outline.fill} />}
      <div aria-hidden='true' className='flex items-center justify-center gap-1 text-defend-board-accent'>
        {symbols.map((symbol) => (
          <svg key={symbol} viewBox='0 0 24 24' className='size-6' fill='none'
            stroke='currentColor' strokeWidth={1.8} strokeLinejoin='round'>
            <path d={SYMBOL_PATHS[symbol]} />
          </svg>
        ))}
      </div>
    </div>
  );
}
