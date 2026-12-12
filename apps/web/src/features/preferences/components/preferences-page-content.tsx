import { useTranslations } from 'next-intl';

import { ItemList, type ItemListEntry } from '@/components/lists';
import { PageHeading } from '@/components/typography';
import { Card, CardContent } from '@/components/ui';
import { SoundSettings } from '@/features/games/audio/components/sound-settings';

import { LocaleSwitch } from './locale-switch';
import { ThemeSwitch } from './theme-switch';
import { TurnNotificationsSwitch } from './turn-notifications-switch';

export function PreferencesPageContent() {
  const t = useTranslations('Preferences');
  const items = [
    {
      id: 'appearance',
      title: t('appearance.title'),
      description: t('appearance.description'),
      content: <ThemeSwitch />,
    },
    {
      id: 'language',
      title: t('language.title'),
      description: t('language.description'),
      content: <LocaleSwitch />,
    },
    {
      id: 'sound',
      title: t('sound.title'),
      description: t('sound.description'),
      content: <SoundSettings />,
    },
    {
      id: 'turn-notifications',
      title: t('turnNotifications.title'),
      description: t('turnNotifications.description'),
      content: <TurnNotificationsSwitch />,
    },
  ] satisfies readonly ItemListEntry[];

  return (
    <>
      <PageHeading
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
      />
      <Card>
        <CardContent>
          <ItemList items={items} ariaLabel={t('title')} />
        </CardContent>
      </Card>
    </>
  );
}
