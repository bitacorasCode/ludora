import type {
    MilCard,
    MilFirstPlayerDrawState,
    MilLastDraw,
    MilMatchPhase,
    MilPlayer,
    MilTurn,
} from '@ludora/contracts/games/mil';

/**
 * Complete match state stored on the server. It includes hidden cards, so send
 * players the result of toMilMatchView instead of this object.
 */
export type MilMatchState = {
    /** Seating order. Turns pass to the next seat. */
    players: MilPlayer[];
    revision: number;
    phase: MilMatchPhase;
    firstPlayerDraw: MilFirstPlayerDrawState & { deck: MilCard[] };
    firstPlayerId: string | null;
    dealerId: string | null;
    stock: MilCard[];
    discardPile: MilCard[];
    hands: Record<string, MilCard[]>;
    turn: MilTurn | null;
    /** `cardIds` stays on the server except for the player who drew them. */
    lastDraw: (MilLastDraw & { cardIds: string[] }) | null;
};

export function getNextSeat(players: readonly MilPlayer[], memberId: string, offset = 1) {
    const seat = players.findIndex((player) => player.memberId === memberId);

    return players[(seat + offset + players.length) % players.length];
}
