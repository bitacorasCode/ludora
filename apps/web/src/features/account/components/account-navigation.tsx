import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SectionNavigation } from '@/components/navigation';
import { ACCOUNT_SECTIONS } from '@/config/routes';

export function AccountNavigation({ actions }: { actions?: ReactNode }) {
  const t = useTranslations('Account');

  return (
    <div className='space-y-4'>
      <SectionNavigation
        title={t('title')}
        ariaLabel={t('navigationLabel')}
        items={ACCOUNT_SECTIONS.map(({ href, label }) => ({
          href,
          label: t(label),
        }))}
      />

      {actions}
    </div>
  );
}
