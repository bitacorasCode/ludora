import type { ThousandCard, ThousandSuit } from '@ludora/contracts/games/thousand';

import { cn } from '@/lib/utils';

const SUIT_SYMBOLS = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠',
} as const satisfies Record<ThousandSuit, string>;

const RED_SUITS: ReadonlySet<ThousandSuit> = new Set(['diamonds', 'hearts']);
const JOKER_SYMBOL = '★';
const JOKER_MARK = 'JK';

/** `xs` is only for the backs of other players' hands. */
export type PlayingCardSize = 'xs' | 'md';

export const PLAYING_CARD_SIZE_CLASSES = {
  xs: 'h-7 w-5 rounded-[3px]',
  md: 'h-20 w-14 rounded-lg sm:h-24 sm:w-16',
} as const satisfies Record<PlayingCardSize, string>;

const CARD_BACK_BORDER_CLASSES = {
  xs: 'border',
  md: 'border-4',
} as const satisfies Record<PlayingCardSize, string>;

type PlayingCardProps = {
  card: ThousandCard;
  label: string;
  className?: string;
};

/** Card face. The visual marks are hidden from assistive technology in favor of the label. */
export function PlayingCard({ card, label, className }: PlayingCardProps) {
  const isJoker = card.suit === null;
  const symbol = isJoker ? JOKER_SYMBOL : SUIT_SYMBOLS[card.suit];
  const corner = isJoker ? JOKER_MARK : card.rank;

  return (
    <span className={cn(
      'relative inline-flex shrink-0 select-none flex-col border border-neutral-300 bg-white p-1 text-sm font-semibold leading-none shadow-sm sm:text-base',
      isJoker ? 'text-violet-700' : RED_SUITS.has(card.suit) ? 'text-red-600' : 'text-neutral-900',
      PLAYING_CARD_SIZE_CLASSES.md,
      className,
    )}>
      <span className='sr-only'>{label}</span>
      <span aria-hidden className='grid justify-items-center gap-0.5 self-start'>
        <span>{corner}</span>
        <span>{symbol}</span>
      </span>
      <span aria-hidden className='m-auto text-2xl sm:text-3xl'>{symbol}</span>
    </span>
  );
}

export function PlayingCardBack({ size = 'md', className }: { size?: PlayingCardSize; className?: string }) {
  return (
    <span aria-hidden className={cn(
      'inline-flex shrink-0 border-white bg-primary bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgb(255_255_255/0.18)_4px_8px)] shadow-sm',
      PLAYING_CARD_SIZE_CLASSES[size],
      CARD_BACK_BORDER_CLASSES[size],
      className,
    )} />
  );
}
