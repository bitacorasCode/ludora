export declare function isReservedGuestNickname(nickname: string): boolean;

export const ROOM_ERROR_CODES: Readonly<{
    full: 'ROOM_FULL';
    gameInvalid: 'ROOM_GAME_INVALID';
    gamePlayerCountInvalid: 'ROOM_GAME_PLAYER_COUNT_INVALID';
    hostRequired: 'ROOM_HOST_REQUIRED';
    hostTargetInvalid: 'ROOM_HOST_TARGET_INVALID';
    invitationInvalid: 'ROOM_INVITATION_INVALID';
    kickTargetInvalid: 'ROOM_KICK_TARGET_INVALID';
    matchColorLocked: 'ROOM_MATCH_COLOR_LOCKED';
    matchColorTaken: 'ROOM_MATCH_COLOR_TAKEN';
    matchInProgress: 'ROOM_MATCH_IN_PROGRESS';
    matchPlacementInvalid: 'ROOM_MATCH_PLACEMENT_INVALID';
    matchPlacementTurn: 'ROOM_MATCH_PLACEMENT_TURN';
    membershipChanged: 'ROOM_MEMBERSHIP_CHANGED';
    playerRemoved: 'ROOM_PLAYER_REMOVED';
}>;
