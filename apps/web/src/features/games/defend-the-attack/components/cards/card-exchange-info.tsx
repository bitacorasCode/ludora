import { CARD_EXCHANGE_REWARD_INCREASE, CARD_EXCHANGE_REWARDS } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ContentDialog } from '@/components/overlays';
import { Button } from '@/components/ui';

const LISTED_EXCHANGE_COUNT = 6;
const rewards = CARD_EXCHANGE_REWARDS.slice(0, LISTED_EXCHANGE_COUNT);

export function CardExchangeInfo({ exchangeCount }: { exchangeCount: number }) {
  const t = useTranslations('DefendTheAttack.cardExchange');
  const reinforcements = useTranslations('DefendTheAttack.reinforcements');
  const [open, setOpen] = useState(false);
  const trigger = <Button type='button' size='sm' variant='secondary'>{t('title')}</Button>;
  const completed = t.rich('completed', {
    count: exchangeCount,
    strong: (count) => <strong className='text-lg font-semibold tabular-nums text-foreground'>{count}</strong>,
  });

  return (
    <ContentDialog open={open} onOpenChange={setOpen} title={t('title')}
      description={completed} trigger={trigger} className='max-w-sm gap-4'>
      <ol role='list' className='grid grid-flow-col grid-cols-2 grid-rows-3 gap-x-4 gap-y-2 text-sm tabular-nums'>
        {rewards.map((armies, index) => (
          <li key={armies}>{t('rewardEntry', { order: index + 1, reward: reinforcements('bonus', { count: armies }) })}</li>
        ))}
      </ol>
      <p className='border-t pt-3 text-sm text-muted-foreground'>
        {t('futureRewards', { armies: CARD_EXCHANGE_REWARD_INCREASE, order: LISTED_EXCHANGE_COUNT })}
      </p>
    </ContentDialog>
  );
}
