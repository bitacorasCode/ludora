const RESERVED_GUEST_NICKNAME_PATTERN = /^(?:guest|invitado)\s+#\s*\p{Decimal_Number}+$/iu;

export function isReservedGuestNickname(nickname) {
    return RESERVED_GUEST_NICKNAME_PATTERN.test(nickname.normalize('NFKC').trim());
}

export const ROOM_RESUME_LIMIT = 12;

export const ROOM_CLOSE_REASON = Object.freeze({
    hostUnavailable: 'host-unavailable',
    inactive: 'inactive',
});

export const ROOM_ERROR_CODES = Object.freeze({
    closed: 'ROOM_CLOSED',
    full: 'ROOM_FULL',
    gameInvalid: 'ROOM_GAME_INVALID',
    gamePlayerCountInvalid: 'ROOM_GAME_PLAYER_COUNT_INVALID',
    hostRequired: 'ROOM_HOST_REQUIRED',
    hostTargetInvalid: 'ROOM_HOST_TARGET_INVALID',
    invitationInvalid: 'ROOM_INVITATION_INVALID',
    inactive: 'ROOM_INACTIVE',
    kickTargetInvalid: 'ROOM_KICK_TARGET_INVALID',
    matchColorLocked: 'ROOM_MATCH_COLOR_LOCKED',
    matchColorTaken: 'ROOM_MATCH_COLOR_TAKEN',
    matchFinished: 'ROOM_MATCH_FINISHED',
    matchInProgress: 'ROOM_MATCH_IN_PROGRESS',
    membershipChanged: 'ROOM_MEMBERSHIP_CHANGED',
    playerRemoved: 'ROOM_PLAYER_REMOVED',
});
