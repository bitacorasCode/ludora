import { createHmac } from 'node:crypto';

import { CRYPTO_ENCODING, HASH_ALGORITHM } from '../common/constants/crypto.js';

export type RoomMemberIdentity = { userId: string } | { guestCredentialHash: string };

/** A member identified by an event ticket, which the API issued after checking the membership. */
export type TicketMemberIdentity = { id: string };

export function getGuestIdentity(roomId: string, guestCredential: string) {
    const guestCredentialHash = createHmac(HASH_ALGORITHM.sha256, guestCredential)
        .update(roomId.toLowerCase())
        .digest(CRYPTO_ENCODING.hex);

    return { guestCredentialHash };
}
