import type { MetadataRoute } from 'next';

import { APP_ROUTES } from '@/config/routes';
import { getPathname } from '@/i18n/navigation';
import { type Locale, routing } from '@/i18n/routing';
import { getSiteUrl } from '@/lib/site/site-url';

const PUBLIC_ROUTES = [
  APP_ROUTES.home,
  APP_ROUTES.games,
  APP_ROUTES.ranking,
  APP_ROUTES.login,
  APP_ROUTES.register,
];

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const getUrl = (locale: Locale, href: string) =>
    new URL(getPathname({ locale, href }), siteUrl).href;

  return PUBLIC_ROUTES.flatMap((href) => {
    const languages = Object.fromEntries(
      routing.locales.map((locale) => [locale, getUrl(locale, href)]),
    );

    return routing.locales.map((locale) => ({
      url: getUrl(locale, href),
      alternates: { languages },
    }));
  });
}
