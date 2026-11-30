import type { ThousandCard, ThousandGroupProblem } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import { useCardLabel } from '../hooks/use-card-label';
import { PLAYING_CARD_SIZE_CLASSES, PlayingCard } from './playing-card';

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
  onLayDown: () => void;
};

/** Three slots where the viewer prepares the trios for their first lay-down. */
export function MeldDraft({
  draft, problems, canMoveSelectionTo, onMoveSelectionTo, onReturnToHand, blockedReason, isReady, isSubmitting, onLayDown,
}: MeldDraftProps) {
  const t = useTranslations('Thousand.draft');
  const getCardLabel = useCardLabel();

  return (
    <section aria-label={t('title')} className='grid w-full max-w-3xl justify-items-center gap-3 rounded-xl border border-dashed border-border p-3'>
      <div className='grid justify-items-center gap-1 text-center'>
        <h3 className='text-sm font-semibold'>{t('title')}</h3>
        <p className='text-xs text-muted-foreground'>{t('description')}</p>
      </div>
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
                        <button type='button' onClick={() => onReturnToHand(card.id)}
                          aria-label={t('returnCard', { card: getCardLabel(card) })}
                          className='block rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'>
                          <PlayingCard card={card} label={getCardLabel(card)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )
                : <span className={cn('block border-2 border-dashed border-border', PLAYING_CARD_SIZE_CLASSES.md)} />}
              <span className={cn('text-xs', problem ? 'text-muted-foreground' : 'font-medium text-primary')}>
                {problem ? t(`problems.${problem}`) : t('ready')}
              </span>
              <Button type='button' size='sm' variant='outline' disabled={!canMoveSelectionTo(index)}
                onClick={() => onMoveSelectionTo(index)}>
                {t('placeHere')}
              </Button>
            </li>
          );
        })}
      </ol>
      <Button type='button' disabled={!isReady || blockedReason !== null || isSubmitting} onClick={onLayDown}>
        {isSubmitting ? t('layingDown') : t('layDown')}
      </Button>
      {blockedReason && <p className='text-xs text-muted-foreground'>{blockedReason}</p>}
    </section>
  );
}
