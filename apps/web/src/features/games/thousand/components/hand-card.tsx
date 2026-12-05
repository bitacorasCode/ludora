import type { ThousandCard } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui';

import { CardButton } from '../../cards/components/card-button';
import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

type HandCardProps = {
  card: ThousandCard;
  /** From the viewer's latest draw; marked while they still play that turn. */
  isNew: boolean;
  isSelectable: boolean;
  isSelected: boolean;
  onToggle: (cardId: string) => void;
};

/** One card in the viewer's hand, pressable to select it while they can play. */
export function HandCard({ card, isNew, isSelectable, isSelected, onToggle }: HandCardProps) {
  const t = useTranslations('Thousand.hand');
  const { getCardLabel } = useEnglishCardLabel();
  const label = isNew ? t('newCard', { card: getCardLabel(card) }) : getCardLabel(card);
  const face = <EnglishCardFace card={card} label={label} />;

  return (
    <>
      {isSelectable
        ? <CardButton isSelected={isSelected} onClick={() => onToggle(card.id)}>{face}</CardButton>
        : face}
      {isNew && (
        <Badge variant='highlight' aria-hidden
          className='pointer-events-none absolute -top-2 left-0 z-10 px-1.5 text-[0.625rem] leading-none shadow-sm'>
          {t('newBadge')}
        </Badge>
      )}
    </>
  );
}
