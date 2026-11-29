import { useTranslations } from 'next-intl';

import artwork from '../board-artwork.json';

export function BoardLegend() {
  const t = useTranslations('DefendTheAttack');

  return (
    <div className='grid gap-x-5 gap-y-2 text-sm text-muted-foreground lg:flex lg:flex-wrap group-data-[board-expanded]/board:text-xs lg:group-data-[board-expanded]/board:justify-between xl:group-data-[board-expanded]/board:text-sm'>
      <ul role='list' className='flex flex-wrap gap-x-4 gap-y-1.5'>
        {Object.entries(artwork.continents).map(([continent, { swatch }]) => (
          <li key={continent} className='flex items-center gap-2'>
            <span aria-hidden='true' className='size-3 rounded-sm' style={{ backgroundColor: swatch }} />
            {t(`continents.${continent}`)}
          </li>
        ))}
      </ul>
      <ul role='list' className='flex flex-wrap gap-x-4 gap-y-1.5'>
        <li className='flex items-center gap-2'>
          <span aria-hidden='true' className='w-5 border-t-2 border-dashed border-current' />
          {t('seaConnection')}
        </li>
        <li><strong className='mr-1 text-foreground'>A</strong>{t('wrapRoutes.alaskaChukotka')}</li>
        <li><strong className='mr-1 text-foreground'>B</strong>{t('wrapRoutes.chileNewZealand')}</li>
      </ul>
    </div>
  );
}
