import { useTranslations } from 'next-intl';

type NamedMember = { name: string | null; guestNumber: number | null };

/** How a room member appears to others: their nickname, or a numbered guest alias. */
export function useMemberName() {
  const t = useTranslations('Rooms.members');

  return ({ name, guestNumber }: NamedMember) => guestNumber === null
    ? name ?? t('guest')
    : t('guestAlias', { number: guestNumber });
}
