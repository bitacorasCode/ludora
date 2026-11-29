import { z } from 'zod';

import { matchMissionSchema, matchOpeningSchema } from '@/features/games/defend-the-attack/schema';
import { gameIdSchema } from '@/features/games/schema';

export const roomIdSchema = z.uuid();
export const roomInviteCodeSchema = z.uuidv4();
export const roomGuestCredentialSchema = z.uuidv4();

export const roomReferenceSchema = z.object({
    id: roomIdSchema,
});

export const roomMutationSchema = z.object({ accepted: z.literal(true) });
export const roomMatchSchema = z.object({ matchId: z.uuid() });

export const roomViewerSchema = z.object({
    memberId: z.uuid(),
    isGuest: z.boolean(),
});

export const roomRosterSchema = z.object({
    capacity: z.int().positive(),
    members: z.array(z.object({
        id: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        isHost: z.boolean(),
        isRegistered: z.boolean(),
        isConnected: z.boolean(),
    })),
});

export const roomDetailsSchema = roomRosterSchema.extend({
    activeMatchId: roomMatchSchema.shape.matchId.nullable(),
    inviteCode: roomInviteCodeSchema.nullable(),
    matchOpening: matchOpeningSchema.nullable(),
    selectedGameId: gameIdSchema.nullable(),
    viewer: roomViewerSchema,
    viewerMission: matchMissionSchema.nullable(),
});

export type RoomReference = z.infer<typeof roomReferenceSchema>;
export type RoomDetails = z.infer<typeof roomDetailsSchema>;
export type ActiveRoomMatch = Omit<RoomDetails, 'activeMatchId' | 'matchOpening'> & {
    activeMatchId: string;
    matchOpening: z.infer<typeof matchOpeningSchema>;
};
export type RoomRoster = z.infer<typeof roomRosterSchema>;
export type RoomViewer = z.infer<typeof roomViewerSchema>;
export type RoomMember = RoomRoster['members'][number];
