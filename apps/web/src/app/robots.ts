import type { MetadataRoute } from 'next';

import { APP_ROUTES } from '@/config/routes';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getSiteUrl } from '@/lib/site/site-url';

const API_PATH_PREFIX = '/api/';
const PRIVATE_ROUTES = [APP_ROUTES.account, APP_ROUTES.rooms];

export default function robots(): MetadataRoute.Robots {
  const privatePaths = routing.locales.flatMap((locale) =>
    PRIVATE_ROUTES.map((href) => getPathname({ locale, href })),
  );

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [API_PATH_PREFIX, ...privatePaths],
    },
    sitemap: new URL('/sitemap.xml', getSiteUrl()).href,
  };
}
