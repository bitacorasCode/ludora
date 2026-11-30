import type { ThousandCard, ThousandGroupProblem } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { ActionButton } from '@/components/buttons';
import { Caption, SubsectionTitle } from '@/components/typography';
import { Button, Card, CardContent, CardDescription, CardHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useCardLabel } from '../hooks/use-card-label';
import { EmptyCardSlot } from './empty-card-slot';
import { PlayingCardButton } from './playing-card-button';

const DRAFT_CARD_OVERLAP_CLASSES = '-ms-8 sm:-ms-9';

type MeldDraftProps = {
  draft: ThousandCard[][];
  problems: (ThousandGroupProblem | null)[];
  canMoveSelectionTo: (index: number) => boolean;
  onMoveSelectionTo: (index: number) => void;
  onReturnToHand: (cardId: string) => void;
  /** Explains why the button is disabled, or null when the viewer can lay down now. */
  blockedReason: string | null;
  isReady: boolean;
  isSubmitting: boolean;
  isLayingDown: boolean;
  onLayDown: () => void;
};

/** Three slots where the viewer prepares the trios for their first lay-down. */
export function MeldDraft({
  draft, problems, canMoveSelectionTo, onMoveSelectionTo, onReturnToHand, blockedReason, isReady, isSubmitting,
  isLayingDown, onLayDown,
}: MeldDraftProps) {
  const t = useTranslations('Thousand.draft');
  const getCardLabel = useCardLabel();
  const titleId = useId();

  return (
    <Card variant='empty' size='sm' role='region' aria-labelledby={titleId} className='w-full max-w-3xl'>
      <CardHeader className='justify-items-center text-center'>
        <SubsectionTitle id={titleId} className='text-base'>{t('title')}</SubsectionTitle>
        <CardDescription className='text-xs'>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent className='grid justify-items-center gap-3'>
        <ol className='flex flex-wrap justify-center gap-4'>
          {draft.map((group, index) => {
            const problem = problems[index];

            return (
              <li key={index} className='grid justify-items-center gap-1.5'>
                <span className='text-xs font-medium'>{t('slot', { number: index + 1 })}</span>
                {group.length > 0
                  ? (
                    <ul role='list' className='flex'>
                      {group.map((card, position) => (
                        <li key={card.id} className={cn(position > 0 && DRAFT_CARD_OVERLAP_CLASSES)}>
                          <PlayingCardButton card={card} label={getCardLabel(card)}
                            aria-label={t('returnCard', { card: getCardLabel(card) })}
                            onClick={() => onReturnToHand(card.id)} />
                        </li>
                      ))}
                    </ul>
                  )
                  : <EmptyCardSlot />}
                <Caption className={cn(!problem && 'font-medium text-primary')}>
                  {problem ? t(`problems.${problem}`) : t('ready')}
                </Caption>
                <Button type='button' size='sm' variant='outline' disabled={!canMoveSelectionTo(index)}
                  onClick={() => onMoveSelectionTo(index)}>
                  {t('placeHere')}
                </Button>
              </li>
            );
          })}
        </ol>
        <ActionButton isPending={isLayingDown} pendingText={t('layingDown')}
          disabled={!isReady || blockedReason !== null || isSubmitting} onClick={onLayDown}>
          {t('layDown')}
        </ActionButton>
        {blockedReason && <Caption>{blockedReason}</Caption>}
      </CardContent>
    </Card>
  );
}
