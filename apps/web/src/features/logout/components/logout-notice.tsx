'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';

import { LOGOUT_NOTICE } from '../config';

export function LogoutNotice() {
  const t = useTranslations('Logout');

  useEffect(() => {
    const url = new URL(window.location.href);

    if (url.searchParams.get(LOGOUT_NOTICE.param) !== LOGOUT_NOTICE.value) return;

    url.searchParams.delete(LOGOUT_NOTICE.param);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    toast.success(t('success'));
  }, [t]);

  return null;
}
