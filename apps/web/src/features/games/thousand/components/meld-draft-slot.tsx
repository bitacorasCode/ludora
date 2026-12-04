import { THOUSAND_GROUP_PROBLEM, THOUSAND_MIN_GROUP_SIZE, type ThousandCard, type ThousandGroupProblem } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

import { CardButton } from '../../cards/components/card-button';
import { EmptyCardSlot } from '../../cards/components/empty-card-slot';
import { EnglishCardFace } from '../../cards/english/components/english-card-face';
import { useEnglishCardLabel } from '../../cards/english/hooks/use-english-card-label';

type MeldDraftSlotProps = {
  number: number;
  cards: ThousandCard[];
  problem: ThousandGroupProblem | null;
  /** Whether the selected cards fit in this trio. */
  canPlace: boolean;
  onPlace: () => void;
  onReturnToHand: (cardId: string) => void;
};

/** One trio being prepared. Its first empty place receives the selected cards. */
export function MeldDraftSlot({ number, cards, problem, canPlace, onPlace, onReturnToHand }: MeldDraftSlotProps) {
  const t = useTranslations('Thousand.draft');
  const { getCardLabel } = useEnglishCardLabel();
  const emptyCount = Math.max(0, THOUSAND_MIN_GROUP_SIZE - cards.length);

  function renderStatus() {
    if (problem === null) return <span className='font-medium text-primary'>{t('ready')}</span>;
    if (problem === THOUSAND_GROUP_PROBLEM.tooFewCards) {
      return <span className='text-muted-foreground'>{t('cardCount', { count: cards.length, total: THOUSAND_MIN_GROUP_SIZE })}</span>;
    }

    return <span className='text-destructive'>{t(`problems.${problem}`)}</span>;
  }

  return (
    <li className='grid justify-items-center gap-1'>
      <p className='flex items-baseline gap-1.5 text-xs'>
        <span className='font-medium'>{t('slot', { number })}</span>
        {renderStatus()}
      </p>
      <div className={cn(
        'flex gap-1 rounded-lg border p-1',
        problem === null ? 'border-primary bg-primary-soft' : 'border-transparent',
      )}>
        {cards.map((card) => (
          <CardButton key={card.id} aria-label={t('returnCard', { card: getCardLabel(card) })}
            className='rounded-md' onClick={() => onReturnToHand(card.id)}>
            <EnglishCardFace card={card} size='sm' label={getCardLabel(card)} />
          </CardButton>
        ))}
        {Array.from({ length: emptyCount }, (_, index) => index === 0 && canPlace
          ? (
            <button key={index} type='button' onClick={onPlace} aria-label={t('placeInSlot', { number })}
              className='group/place rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'>
              <EmptyCardSlot size='sm' className='border-primary/60 bg-primary-soft/60 group-hover/place:border-primary' />
            </button>
          )
          : <EmptyCardSlot key={index} size='sm' />)}
      </div>
    </li>
  );
}
