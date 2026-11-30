import { type EnglishCard, type EnglishSuit, isEnglishJoker, isEnglishRedCard } from '@ludora/contracts/cards/english';

import { cn } from '@/lib/utils';

import { CARD_PAPER_CLASSES, CARD_SIZE_CLASSES } from '../../card-styles';

const SUIT_SYMBOLS = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠',
} as const satisfies Record<EnglishSuit, string>;

const JOKER_SYMBOL = '★';
const JOKER_MARK = 'JK';

const CARD_INK_CLASSES = {
  black: 'text-neutral-900',
  joker: 'text-violet-700',
  red: 'text-red-600',
} as const;

function getInkClasses(card: EnglishCard) {
  if (isEnglishJoker(card)) return CARD_INK_CLASSES.joker;
  return isEnglishRedCard(card) ? CARD_INK_CLASSES.red : CARD_INK_CLASSES.black;
}

type EnglishCardFaceProps = {
  card: EnglishCard;
  label: string;
  className?: string;
};

/** Card face. The visual marks are hidden from assistive technology in favor of the label. */
export function EnglishCardFace({ card, label, className }: EnglishCardFaceProps) {
  const symbol = isEnglishJoker(card) ? JOKER_SYMBOL : SUIT_SYMBOLS[card.suit];
  const corner = isEnglishJoker(card) ? JOKER_MARK : card.rank;

  return (
    <span className={cn(
      'relative inline-flex shrink-0 select-none flex-col p-1 text-sm font-semibold leading-none sm:text-base',
      CARD_PAPER_CLASSES,
      CARD_SIZE_CLASSES.md,
      getInkClasses(card),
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
