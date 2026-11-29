import 'server-only';

const SITE_URL_PROTOCOLS = ['https:', 'http:'];

/**
 * Public origin used for absolute links in robots.txt and the sitemap. Vercel
 * builds fall back to the project's production domain when SITE_URL is unset.
 */
export function getSiteUrl(): URL {
    const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;
    const value = SITE_URL
        || (VERCEL_PROJECT_PRODUCTION_URL && `https://${VERCEL_PROJECT_PRODUCTION_URL}`);

    if (!value) {
        throw new Error('Missing SITE_URL environment variable.');
    }

    const url = URL.parse(value);

    if (!url || !SITE_URL_PROTOCOLS.includes(url.protocol) || url.username || url.password) {
        throw new Error('SITE_URL must be an HTTP(S) origin without credentials.');
    }

    return new URL(url.origin);
}
