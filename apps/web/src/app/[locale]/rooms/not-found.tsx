import { getLocale } from 'next-intl/server';

import { NotFoundPageContent } from '@/features/not-found';
import { resolveLocale } from '@/i18n/resolve-locale';

export default async function RoomsNotFound() {
  const locale = resolveLocale(await getLocale());

  return <NotFoundPageContent locale={locale} />;
}
