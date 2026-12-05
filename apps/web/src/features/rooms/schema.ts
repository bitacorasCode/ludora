import { DEFEND_THE_ATTACK_GAME_ID, type GameId, THOUSAND_GAME_ID } from '@ludora/contracts/games';
import { z } from 'zod';

import { defendTheAttackMatchViewSchema, matchMissionSchema } from '@/features/games/defend-the-attack/schema';
import { gameIdSchema } from '@/features/games/schema';
import { thousandMatchViewSchema } from '@/features/games/thousand/schema';

export const roomIdSchema = z.uuid();
export const roomInviteCodeSchema = z.uuidv4();
export const roomGuestCredentialSchema = z.uuidv4();
const roomCapacitySchema = z.int().positive();

export const roomReferenceSchema = z.object({
    id: roomIdSchema,
});

export const roomMutationSchema = z.object({ accepted: z.literal(true) });
export const roomMatchSchema = z.object({ matchId: z.uuid() });
export const activeRoomsSchema = z.array(roomReferenceSchema.extend({
    activeMatchId: roomMatchSchema.shape.matchId.nullable(),
    selectedGameId: gameIdSchema.nullable(),
    capacity: roomCapacitySchema,
    hostNickname: z.string(),
    memberCount: z.int().positive(),
}));

export const roomViewerSchema = z.object({
    memberId: z.uuid(),
    isGuest: z.boolean(),
});

export const roomRosterSchema = z.object({
    capacity: roomCapacitySchema,
    members: z.array(z.object({
        id: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        isHost: z.boolean(),
        isRegistered: z.boolean(),
        isConnected: z.boolean(),
    })),
});

// `gameId` tells which game's state the room is carrying.
export const roomMatchViewSchema = z.discriminatedUnion('gameId', [
    z.object({
        gameId: z.literal(DEFEND_THE_ATTACK_GAME_ID),
        state: defendTheAttackMatchViewSchema,
        viewerMission: matchMissionSchema.nullable(),
    }),
    z.object({
        gameId: z.literal(THOUSAND_GAME_ID),
        state: thousandMatchViewSchema,
    }),
]);

export const roomDetailsSchema = roomRosterSchema.extend({
    activeMatchId: roomMatchSchema.shape.matchId.nullable(),
    inviteCode: roomInviteCodeSchema.nullable(),
    match: roomMatchViewSchema.nullable(),
    selectedGameId: gameIdSchema.nullable(),
    viewer: roomViewerSchema,
});

export type RoomReference = z.infer<typeof roomReferenceSchema>;
export type RoomDetails = z.infer<typeof roomDetailsSchema>;
export type RoomMatchView = z.infer<typeof roomMatchViewSchema>;
/** A room with an active match, optionally narrowed to one game. */
export type ActiveRoomMatch<TGameId extends GameId = GameId> = Omit<RoomDetails, 'activeMatchId' | 'match'> & {
    activeMatchId: string;
    match: Extract<RoomMatchView, { gameId: TGameId }>;
};
export type RoomRoster = z.infer<typeof roomRosterSchema>;
export type RoomViewer = z.infer<typeof roomViewerSchema>;
export type RoomMember = RoomRoster['members'][number];
