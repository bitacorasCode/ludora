import { vi } from 'vitest';

import { MATCH_ID, ROOM_ID } from '../../../test/fixtures/rooms.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { MATCH_UPDATES_CHANNEL } from './match-events.js';
import { RoomMatchRepository } from './room-match.repository.js';

describe('RoomMatchRepository.notifyUpdate', () => {
    it('sends only the room, match and revision to pg_notify through the supplied transaction', async () => {
        const executeRaw = vi.fn().mockResolvedValue(1);
        const tx = { $executeRaw: executeRaw } as unknown as Prisma.TransactionClient;
        const repository = new RoomMatchRepository({} as PrismaService);
        const update = { roomId: ROOM_ID, matchId: MATCH_ID, revision: 12 };

        await repository.notifyUpdate(update, tx);

        expect(executeRaw).toHaveBeenCalledExactlyOnceWith(
            ['SELECT pg_notify(', ', ', ')'],
            MATCH_UPDATES_CHANNEL,
            JSON.stringify(update),
        );
    });
});
