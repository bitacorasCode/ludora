// Local browser-test support. Never imported by the application.
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env', import.meta.url), quiet: true });

export const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
export const TEMPORARY_EMAIL = /^e2e-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}@example\.test$/;

export function getLocalDatabaseUrl() {
  if (!process.env.DATABASE_URL) throw new Error('Missing DATABASE_URL for the local API fixture.');
  const database = new URL(process.env.DATABASE_URL);
  if (
    !['postgres:', 'postgresql:'].includes(database.protocol)
    || !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname)
    || process.env.NODE_ENV === 'production'
  ) {
    throw new Error('Temporary E2E accounts can only be accessed in a local development database.');
  }

  return database;
}
