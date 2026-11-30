import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Caption } from '@/components/typography';
import { Badge } from '@/components/ui';
import { PlayerChip } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { HiddenHand } from '../../cards/components/hidden-hand';
import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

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
  const { getCardLabel } = useEnglishCardLabel();
  const { memberId, name, handCount, isDealer, isTurn, firstPlayerCard, isOutOfFirstPlayerDraw } = player;

  return (
    <div data-card-deal-target={memberId} className='grid min-w-0 max-w-full justify-items-center gap-2'>
      <PlayerChip name={name} isActive={isTurn}>
        {isTurn && <Badge>{t('turn')}</Badge>}
        {isDealer && <Badge variant='secondary'>{t('dealer')}</Badge>}
      </PlayerChip>
      {firstPlayerCard && (
        <EnglishCardFace card={firstPlayerCard} label={t('firstPlayerCard', { card: getCardLabel(firstPlayerCard) })}
          className={cn(isOutOfFirstPlayerDraw && 'opacity-40')} />
      )}
      {!firstPlayerCard && showHandBacks && handCount > 0 && (
        <div className='grid justify-items-center gap-1'>
          <HiddenHand count={handCount} />
          <Caption>{t('cards', { count: handCount })}</Caption>
        </div>
      )}
      {children}
    </div>
  );
}
