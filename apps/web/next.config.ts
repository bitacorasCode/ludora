import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

import { ENV_ENABLED_FLAG } from './src/config/environment';
import { routing } from './src/i18n/routing';

const NEXT_OUTPUT_DIRECTORIES = {
    app: '.next',
    e2e: '.next-e2e',
} as const;

// Static baseline. A nonce-based Content-Security-Policy is planned separately
// because it must be validated against cacheComponents.
const SECURITY_HEADERS = [
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
];

const nextConfig: NextConfig = {
    /* config options here */
    distDir: process.env.LUDORA_E2E === ENV_ENABLED_FLAG
        ? NEXT_OUTPUT_DIRECTORIES.e2e
        : NEXT_OUTPUT_DIRECTORIES.app,
    cacheComponents: true,
    partialPrefetching: true,
    experimental: {
        agentUpgrade: 'security',
        globalNotFound: true,
    },
    async headers() {
        return [{ source: '/:path*', headers: SECURITY_HEADERS }];
    },
    async rewrites() {
        return {
            afterFiles: [
                {
                    // Keep missing root files from being interpreted as a locale.
                    source: '/:file([^/]*\\.[^/]*)',
                    destination: `/${routing.defaultLocale}/:file`,
                },
            ],
        };
    },
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);

