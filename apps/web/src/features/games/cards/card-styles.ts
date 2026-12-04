/** `xs` is for small backs, such as other players' hands; `sm` for cards on the table; `md` for the viewer's hand. */
export type CardSize = 'xs' | 'sm' | 'md';

/** Sizes that show a readable face. */
export type CardFaceSize = Exclude<CardSize, 'xs'>;

export const CARD_SIZE_CLASSES = {
  xs: 'h-7 w-5 rounded-[3px]',
  sm: 'h-14 w-10 rounded-md sm:h-16 sm:w-11',
  md: 'h-20 w-14 rounded-lg sm:h-24 sm:w-16',
} as const satisfies Record<CardSize, string>;

// Card faces keep the color of printed paper in every theme, so they stay outside the app palette.
export const CARD_PAPER_CLASSES = 'border border-neutral-300 bg-white shadow-sm';
