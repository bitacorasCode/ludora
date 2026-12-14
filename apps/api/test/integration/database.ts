import type { PrismaService } from '../../src/prisma/prisma.service.js';

// A database of its own, so integration tests never touch development data.
const INTEGRATION_DATABASE_NAME = 'ludora_integration';

/** Points the configured connection at the integration database of the same server. */
export function getIntegrationDatabaseUrl(databaseUrl: string | undefined) {
    if (!databaseUrl) throw new Error('Integration tests need DATABASE_URL to reach PostgreSQL.');

    const url = new URL(databaseUrl);
    url.pathname = `/${INTEGRATION_DATABASE_NAME}`;
    return url.toString();
}

export function getIntegrationDatabaseName() {
    return INTEGRATION_DATABASE_NAME;
}

/** Rooms, members, bans, matches, and sessions go with their users and rooms. */
export async function resetDatabase(prisma: PrismaService) {
    await prisma.$executeRawUnsafe('TRUNCATE TABLE users, rooms CASCADE');
}

let userCount = 0;

export function createVerifiedUser(prisma: PrismaService, nickname = `Player ${++userCount}`) {
    const handle = `${nickname.toLowerCase().replaceAll(' ', '-')}-${userCount}`;

    return prisma.user.create({
        data: { nickname: handle, email: `${handle}@example.test`, emailVerifiedAt: new Date() },
        select: { id: true },
    });
}
