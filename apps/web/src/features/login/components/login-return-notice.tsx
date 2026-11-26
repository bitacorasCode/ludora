import { useTranslations } from 'next-intl';

import { APP_ROUTES, findAccountSection } from '@/config/routes';
import type { AuthReturnTo } from '@/lib/auth/return-to';

export function LoginReturnNotice({ returnTo }: { returnTo?: AuthReturnTo }) {
  const t = useTranslations();
  const section = findAccountSection(returnTo);

  if (!section && !returnTo?.startsWith(`${APP_ROUTES.roomInvite}/`)) return null;

  const message = section
    ? t('Login.continueToSection', { section: t(`Account.${section.label}`) })
    : t('Login.returnToRoomInvitation');

  return <p className='mb-4 text-sm text-muted-foreground'>{message}</p>;
}
