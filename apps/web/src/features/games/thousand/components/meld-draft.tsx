import type { ThousandCard, ThousandGroupProblem } from '@ludora/contracts/games/thousand';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { ActionButton } from '@/components/buttons';
import { Caption, SubsectionTitle } from '@/components/typography';
import { Button, Card, CardContent, CardHeader, Popover, PopoverContent, PopoverTrigger } from '@/components/ui';

import { MeldDraftSlot } from './meld-draft-slot';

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
  const titleId = useId();
  const readyCount = problems.filter((problem) => problem === null).length;

  return (
    <Card variant='empty' size='sm' role='region' aria-labelledby={titleId} className='w-full'>
      <CardHeader className='flex flex-wrap items-center gap-x-3 gap-y-1'>
        <SubsectionTitle id={titleId} className='text-base'>{t('title')}</SubsectionTitle>
        <Caption>{t('progress', { ready: readyCount, total: draft.length })}</Caption>
        <Popover>
          <PopoverTrigger asChild>
            <Button type='button' size='icon-xs' variant='ghost' aria-label={t('help')}>?</Button>
          </PopoverTrigger>
          <PopoverContent className='text-sm'>{t('description')}</PopoverContent>
        </Popover>
      </CardHeader>
      <CardContent className='flex flex-wrap items-end justify-center gap-x-6 gap-y-3'>
        <ol className='flex flex-wrap justify-center gap-4'>
          {draft.map((group, index) => (
            <MeldDraftSlot key={index} number={index + 1} cards={group} problem={problems[index]}
              canPlace={canMoveSelectionTo(index)} onPlace={() => onMoveSelectionTo(index)}
              onReturnToHand={onReturnToHand} />
          ))}
        </ol>
        <div className='grid justify-items-center gap-1'>
          <ActionButton isPending={isLayingDown} pendingText={t('layingDown')}
            disabled={!isReady || blockedReason !== null || isSubmitting} onClick={onLayDown}>
            {t('layDown')}
          </ActionButton>
          {blockedReason && <Caption className='max-w-52 text-center'>{blockedReason}</Caption>}
        </div>
      </CardContent>
    </Card>
  );
}
