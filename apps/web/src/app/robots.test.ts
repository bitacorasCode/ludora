import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import robots from './robots';

describe('robots.txt', () => {
  beforeEach(() => vi.stubEnv('SITE_URL', 'https://ludora.cl'));
  afterEach(() => vi.unstubAllEnvs());

  it('blocks the API and private sections in every locale and links the sitemap', () => {
    expect(robots()).toEqual({
      rules: {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/es/account', '/es/rooms', '/en/account', '/en/rooms'],
      },
      sitemap: 'https://ludora.cl/sitemap.xml',
    });
  });
});
