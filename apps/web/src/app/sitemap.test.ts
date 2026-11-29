import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import sitemap from './sitemap';

describe('sitemap.xml', () => {
  beforeEach(() => vi.stubEnv('SITE_URL', 'https://ludora.cl'));
  afterEach(() => vi.unstubAllEnvs());

  it('lists each public page once per locale with its language alternates', () => {
    const entries = sitemap();
    const games = entries.filter(({ url }) => url.endsWith('/games'));

    expect(games).toEqual([
      {
        url: 'https://ludora.cl/es/games',
        alternates: { languages: { es: 'https://ludora.cl/es/games', en: 'https://ludora.cl/en/games' } },
      },
      {
        url: 'https://ludora.cl/en/games',
        alternates: { languages: { es: 'https://ludora.cl/es/games', en: 'https://ludora.cl/en/games' } },
      },
    ]);
  });

  it('leaves out private and session-specific pages', () => {
    const urls = sitemap().map(({ url }) => url);

    expect(urls).toContain('https://ludora.cl/es');
    expect(urls.some((url) => /\/(account|rooms|reset-password|verify-email)/.test(url))).toBe(false);
  });
});
