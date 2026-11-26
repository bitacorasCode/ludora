import { Prisma } from '../generated/prisma/client.js';

export const ROOM_TRANSACTION_OPTIONS = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted };
