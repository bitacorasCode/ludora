/** `xs` is for small backs, such as other players' hands; `md` is the table size. */
export type CardSize = 'xs' | 'md';

export const CARD_SIZE_CLASSES = {
  xs: 'h-7 w-5 rounded-[3px]',
  md: 'h-20 w-14 rounded-lg sm:h-24 sm:w-16',
} as const satisfies Record<CardSize, string>;

// Card faces keep the color of printed paper in every theme, so they stay outside the app palette.
export const CARD_PAPER_CLASSES = 'border border-neutral-300 bg-white shadow-sm';
