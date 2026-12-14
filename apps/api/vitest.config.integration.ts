import { existsSync } from 'node:fs';

import { defineConfig } from 'vitest/config';

import { getIntegrationDatabaseUrl } from './test/integration/database.js';

// CI provides DATABASE_URL directly; locally it comes from the API's .env.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.integration-spec.ts'],
    globalSetup: ['./test/integration/global-setup.ts'],
    env: { DATABASE_URL: getIntegrationDatabaseUrl(process.env.DATABASE_URL) },
    // The files share one database, which each test empties first.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
