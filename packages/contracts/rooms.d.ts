export declare function isReservedGuestNickname(nickname: string): boolean;

export const ROOM_ERROR_CODES: Readonly<{
    full: 'ROOM_FULL';
    hostRequired: 'ROOM_HOST_REQUIRED';
    hostTargetInvalid: 'ROOM_HOST_TARGET_INVALID';
    invitationInvalid: 'ROOM_INVITATION_INVALID';
    kickTargetInvalid: 'ROOM_KICK_TARGET_INVALID';
    membershipChanged: 'ROOM_MEMBERSHIP_CHANGED';
    playerRemoved: 'ROOM_PLAYER_REMOVED';
}>;
