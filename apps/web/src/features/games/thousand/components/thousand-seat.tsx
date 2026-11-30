import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { useCardLabel } from '../hooks/use-card-label';
import { OpponentHand } from './opponent-hand';
import { PlayingCard } from './playing-card';

export type ThousandSeatPlayer = {
  memberId: string;
  name: string;
  handCount: number;
  isDealer: boolean;
  isTurn: boolean;
  firstPlayerCard: ThousandCard | null;
  /** Lost an earlier tie-break round and no longer draws for the first turn. */
  isOutOfFirstPlayerDraw: boolean;
};

type ThousandSeatProps = {
  player: ThousandSeatPlayer;
  /** Shows the hand from behind; the viewer's own seat shows the faces instead. */
  showHandBacks?: boolean;
  children?: ReactNode;
};

export function ThousandSeat({ player, showHandBacks = true, children }: ThousandSeatProps) {
  const t = useTranslations('Thousand.seat');
  const getCardLabel = useCardLabel();
  const { memberId, name, handCount, isDealer, isTurn, firstPlayerCard, isOutOfFirstPlayerDraw } = player;

  return (
    <div data-thousand-deal-target={memberId} className='grid min-w-0 max-w-full justify-items-center gap-2'>
      <div className={cn(
        'flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5',
        isTurn && 'border-primary ring-2 ring-primary/30',
      )}>
        <span className='truncate text-sm font-medium' title={name}>{name}</span>
        {isTurn && <span className='shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground'>{t('turn')}</span>}
        {isDealer && <span className='shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground'>{t('dealer')}</span>}
      </div>
      {firstPlayerCard && (
        <PlayingCard card={firstPlayerCard} label={t('firstPlayerCard', { card: getCardLabel(firstPlayerCard) })}
          className={cn(isOutOfFirstPlayerDraw && 'opacity-40')} />
      )}
      {!firstPlayerCard && showHandBacks && handCount > 0 && (
        <div className='grid justify-items-center gap-1'>
          <OpponentHand count={handCount} />
          <span className='text-xs text-muted-foreground'>{t('cards', { count: handCount })}</span>
        </div>
      )}
      {children}
    </div>
  );
}
