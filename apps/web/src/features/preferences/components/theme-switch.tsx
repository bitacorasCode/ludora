'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useId } from 'react';

import { Switch } from '@/components/ui';
import { THEME } from '@/config/theme';
import { useIsHydrated } from '@/hooks';

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations('ThemeSwitch');
  const id = useId();
  const mounted = useIsHydrated();
  const isDark = resolvedTheme === THEME.dark;

  return (
    <div className='flex items-center gap-2'>
      <Switch
        id={id}
        aria-label={t('label')}
        checked={mounted && isDark}
        disabled={!mounted}
        onCheckedChange={(checked) =>
          setTheme(checked ? THEME.dark : THEME.light)
        }
      />
      <span aria-hidden='true' className='text-sm text-muted-foreground'>
        {mounted && t(isDark ? 'dark' : 'light')}
      </span>
    </div>
  );
}
