import { DEFEND_THE_ATTACK_TERRITORY_IDS, MATCH_PLAYER_COLORS, type MatchPlayerColor } from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

export const joinRoomSchema = z.strictObject({
    inviteCode: z.uuidv4(),
});

export const guestRoomAccessSchema = z.strictObject({
    guestCredential: z.uuidv4(),
});

export const joinGuestRoomSchema = joinRoomSchema.extend(guestRoomAccessSchema.shape);

export const roomMemberSchema = z.strictObject({
    memberId: z.uuid().toLowerCase(),
});

export const guestRoomMemberSchema = roomMemberSchema.extend(guestRoomAccessSchema.shape);

export const roomMemberTargetSchema = roomMemberSchema.extend({
    targetMemberId: z.uuid().toLowerCase(),
});

export const rotateRoomInviteSchema = roomMemberSchema.extend(joinRoomSchema.shape);

export const selectRoomGameSchema = roomMemberSchema.extend({
    gameId: z.string().min(1),
});

const matchMemberSchema = roomMemberSchema.extend({
    matchId: z.uuid().toLowerCase(),
});

export const openingColorSchema = matchMemberSchema.extend({
    color: z.enum(Object.keys(MATCH_PLAYER_COLORS) as MatchPlayerColor[]),
});

export const guestOpeningColorSchema = openingColorSchema.extend(guestRoomAccessSchema.shape);

export const openingRollSchema = matchMemberSchema.extend({
    round: z.int().positive(),
});

export const guestOpeningRollSchema = openingRollSchema.extend(guestRoomAccessSchema.shape);

export const initialPlacementSchema = matchMemberSchema.extend({
    placements: z.array(z.strictObject({
        territoryId: z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS),
        armies: z.int().positive(),
    })).min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});

export const guestInitialPlacementSchema = initialPlacementSchema.extend(guestRoomAccessSchema.shape);

export type JoinRoomDto = z.infer<typeof joinRoomSchema>;
export type JoinGuestRoomDto = z.infer<typeof joinGuestRoomSchema>;
export type GuestRoomAccessDto = z.infer<typeof guestRoomAccessSchema>;
export type RoomMemberDto = z.infer<typeof roomMemberSchema>;
export type GuestRoomMemberDto = z.infer<typeof guestRoomMemberSchema>;
export type RoomMemberTargetDto = z.infer<typeof roomMemberTargetSchema>;
export type RotateRoomInviteDto = z.infer<typeof rotateRoomInviteSchema>;
export type SelectRoomGameDto = z.infer<typeof selectRoomGameSchema>;
export type OpeningColorDto = z.infer<typeof openingColorSchema>;
export type GuestOpeningColorDto = z.infer<typeof guestOpeningColorSchema>;
export type OpeningRollDto = z.infer<typeof openingRollSchema>;
export type GuestOpeningRollDto = z.infer<typeof guestOpeningRollSchema>;
export type InitialPlacementDto = z.infer<typeof initialPlacementSchema>;
export type GuestInitialPlacementDto = z.infer<typeof guestInitialPlacementSchema>;
