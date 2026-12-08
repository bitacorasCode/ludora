import { useTranslations } from 'next-intl';

type NamedMember = { name: string | null; guestNumber: number | null };

export function useMemberName() {
  const t = useTranslations('Rooms.members');

  return ({ name, guestNumber }: NamedMember) => guestNumber === null
    ? name ?? t('guest')
    : t('guestAlias', { number: guestNumber });
}
