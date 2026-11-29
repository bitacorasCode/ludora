import { afterEach, describe, expect, it, vi } from 'vitest';

import { getSiteUrl } from './site-url';

describe('getSiteUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  function stubSiteEnvironment(siteUrl: string, vercelProductionUrl: string) {
    vi.stubEnv('SITE_URL', siteUrl);
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', vercelProductionUrl);
  }

  it('uses SITE_URL and keeps only its origin', () => {
    stubSiteEnvironment('https://ludora.cl/es?ref=1', 'ludora.vercel.app');

    expect(getSiteUrl().href).toBe('https://ludora.cl/');
  });

  it('falls back to the Vercel production domain over HTTPS', () => {
    stubSiteEnvironment('', 'ludora.cl');

    expect(getSiteUrl().href).toBe('https://ludora.cl/');
  });

  it('fails without any site origin', () => {
    stubSiteEnvironment('', '');

    expect(() => getSiteUrl()).toThrow('Missing SITE_URL environment variable.');
  });

  it.each([
    ['an unsupported protocol', 'ftp://ludora.cl'],
    ['embedded credentials', 'https://user:secret@ludora.cl'],
    ['an unparseable value', 'not a url'],
  ])('rejects %s', (_case, siteUrl) => {
    stubSiteEnvironment(siteUrl, '');

    expect(() => getSiteUrl()).toThrow('SITE_URL must be an HTTP(S) origin without credentials.');
  });
});
