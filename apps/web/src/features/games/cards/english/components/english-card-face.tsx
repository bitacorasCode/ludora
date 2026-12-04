import { type EnglishCard, type EnglishSuit, isEnglishJoker, isEnglishRedCard } from '@ludora/contracts/cards/english';

import { cn } from '@/lib/utils';

import { CARD_PAPER_CLASSES, CARD_SIZE_CLASSES, type CardFaceSize } from '../../card-styles';

const SUIT_SYMBOLS = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠',
} as const satisfies Record<EnglishSuit, string>;

const JOKER_SYMBOL = '★';
const JOKER_MARK = 'JK';

// Small faces have no room for a corner suit, so they show the rank in the corner
// and one large suit in the middle.
const FACE_LAYOUTS = {
  sm: { card: 'p-1 text-xs sm:text-sm', symbol: 'text-2xl', showsCornerSuit: false },
  md: { card: 'p-1 text-sm sm:text-base', symbol: 'text-2xl sm:text-3xl', showsCornerSuit: true },
} as const satisfies Record<CardFaceSize, { card: string; symbol: string; showsCornerSuit: boolean }>;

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
  size?: CardFaceSize;
  className?: string;
};

/** Card face. The visual marks are hidden from assistive technology in favor of the label. */
export function EnglishCardFace({ card, label, size = 'md', className }: EnglishCardFaceProps) {
  const symbol = isEnglishJoker(card) ? JOKER_SYMBOL : SUIT_SYMBOLS[card.suit];
  const corner = isEnglishJoker(card) ? JOKER_MARK : card.rank;
  const layout = FACE_LAYOUTS[size];

  return (
    <span className={cn(
      'relative inline-flex shrink-0 select-none flex-col font-semibold leading-none',
      layout.card,
      CARD_PAPER_CLASSES,
      CARD_SIZE_CLASSES[size],
      getInkClasses(card),
      className,
    )}>
      <span className='sr-only'>{label}</span>
      <span aria-hidden className='grid justify-items-center gap-0.5 self-start'>
        <span>{corner}</span>
        {layout.showsCornerSuit && <span>{symbol}</span>}
      </span>
      <span aria-hidden className={cn('m-auto', layout.symbol)}>{symbol}</span>
    </span>
  );
}
