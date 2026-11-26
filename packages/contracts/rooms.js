export const ROOM_GUEST_NAME_MAX_LENGTH = 32;

export const ROOM_ERROR_CODES = Object.freeze({
    full: 'ROOM_FULL',
    hostRequired: 'ROOM_HOST_REQUIRED',
    hostTargetInvalid: 'ROOM_HOST_TARGET_INVALID',
    invitationInvalid: 'ROOM_INVITATION_INVALID',
    kickTargetInvalid: 'ROOM_KICK_TARGET_INVALID',
    membershipChanged: 'ROOM_MEMBERSHIP_CHANGED',
    playerRemoved: 'ROOM_PLAYER_REMOVED',
});
