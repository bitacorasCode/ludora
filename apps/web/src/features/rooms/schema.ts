import { ROOM_GUEST_NAME_MAX_LENGTH } from '@ludora/contracts/rooms';
import { z } from 'zod';

export const roomIdSchema = z.uuid();
export const roomInviteCodeSchema = z.uuidv4();
export const roomGuestCredentialSchema = z.uuidv4();
export const roomGuestNameSchema = z.string().trim().min(1).max(ROOM_GUEST_NAME_MAX_LENGTH);

export const roomReferenceSchema = z.object({
    id: roomIdSchema,
});

export const roomDetailsSchema = z.object({
    capacity: z.int().positive(),
    inviteCode: roomInviteCodeSchema.nullable(),
    members: z.array(z.object({
        id: z.uuid(),
        name: z.string().nullable(),
        isHost: z.boolean(),
    })),
});

export type RoomReference = z.infer<typeof roomReferenceSchema>;
export type RoomDetails = z.infer<typeof roomDetailsSchema>;
