import { execFileSync } from 'node:child_process';

import { Client } from 'pg';

import { getIntegrationDatabaseName, getIntegrationDatabaseUrl } from './database.js';

/** Creates the integration database when missing and applies every committed migration. */
export default async function setup() {
    const databaseUrl = process.env.DATABASE_URL;
    const integrationUrl = getIntegrationDatabaseUrl(databaseUrl);
    const name = getIntegrationDatabaseName();
    const client = new Client({ connectionString: databaseUrl });

    await client.connect();
    try {
        const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
        if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
    } finally {
        await client.end();
    }

    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy', '--config', 'prisma7.config.ts'], {
        env: { ...process.env, DATABASE_URL: integrationUrl },
        stdio: 'ignore',
    });
}
