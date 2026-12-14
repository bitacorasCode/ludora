import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { DEFEND_THE_ATTACK_MATCH_PHASE } from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ForbiddenException, HttpStatus } from '@nestjs/common';
import { vi } from 'vitest';

import { ANA, BRUNO, createTurnsState } from '../../../test/fixtures/defend-the-attack.js';
import { createRoomTransaction, HOST_USER_ID, MATCH_ID, ROOM_ID } from '../../../test/fixtures/rooms.js';
import type { RoomEventsPublisher } from '../../events/room-events.publisher.js';
import { ROOM_TRANSACTION_OPTIONS } from '../../rooms/room-transaction.js';
import type { RoomsService } from '../../rooms/rooms.service.js';
import { type DefendTheAttackMatchState, toDefendTheAttackMatchView } from '../defend-the-attack/rules/match-state.js';
import { MatchStateService } from './match-state.service.js';
import type { RoomMatchRepository } from './room-match.repository.js';

const game = {
    gameId: DEFEND_THE_ATTACK_GAME_ID,
    isFinished: (state: DefendTheAttackMatchState) => state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.finished,
    toView: toDefendTheAttackMatchView,
};
const identity = { userId: HOST_USER_ID };
const member = { matchId: MATCH_ID, memberId: ANA };

function setup(state: DefendTheAttackMatchState | null = createTurnsState()) {
    const { tx, runTransaction, prisma } = createRoomTransaction();
    const rooms = {
        lockMatchForMember: vi.fn<RoomsService['lockMatchForMember']>().mockResolvedValue({ id: ROOM_ID }),
        finishMatch: vi.fn(),
    };
    const matches = {
        findState: vi.fn().mockResolvedValue(state),
        updateState: vi.fn(),
    };
    const roomEvents = { notifyMatchChanged: vi.fn() };
    const service = new MatchStateService(
        prisma, rooms as unknown as RoomsService, matches as unknown as RoomMatchRepository, roomEvents as unknown as RoomEventsPublisher,
    );

    return { service, rooms, matches, roomEvents, tx, runTransaction };
}

describe('MatchStateService.applyMove', () => {
    it('locks the room before reading the match, saves the move and publishes its revision in the transaction', async () => {
        const state = createTurnsState({
            missions: {
                [ANA]: { kind: 'territories', count: 18, minimumArmies: 2 },
                [BRUNO]: { kind: 'territories', count: 24, minimumArmies: 1 },
            },
        });
        const { service, rooms, matches, tx, runTransaction, roomEvents } = setup(state);
        const next = { ...state, revision: state.revision + 1 };
        const move = vi.fn().mockReturnValue(next);

        await expect(service.applyMove(game, ROOM_ID, identity, member, move)).resolves.toMatchObject({
            revision: next.revision, mission: state.missions[ANA],
        });

        expect(runTransaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), ROOM_TRANSACTION_OPTIONS);
        expect(rooms.lockMatchForMember).toHaveBeenCalledExactlyOnceWith(ROOM_ID, identity, member, tx);
        expect(rooms.lockMatchForMember).toHaveBeenCalledBefore(matches.findState);
        expect(matches.findState).toHaveBeenCalledExactlyOnceWith(game.gameId, ROOM_ID, MATCH_ID, tx);
        expect(move).toHaveBeenCalledExactlyOnceWith(state);
        expect(matches.updateState).toHaveBeenCalledExactlyOnceWith(ROOM_ID, MATCH_ID, next, tx);
        expect(matches.updateState).toHaveBeenCalledBefore(roomEvents.notifyMatchChanged);
        expect(roomEvents.notifyMatchChanged).toHaveBeenCalledExactlyOnceWith({ roomId: ROOM_ID, matchId: MATCH_ID, revision: next.revision }, tx);
        expect(rooms.finishMatch).not.toHaveBeenCalled();
    });

    it('records the end of a newly finished match within the same transaction', async () => {
        const { service, rooms, matches, tx, roomEvents } = setup();

        await expect(service.applyMove(game, ROOM_ID, identity, member, (state) => ({
            ...state,
            phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished,
            revision: state.revision + 1,
        }))).resolves.toMatchObject({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished });

        expect(rooms.finishMatch).toHaveBeenCalledExactlyOnceWith(ROOM_ID, MATCH_ID, tx);
        expect(matches.updateState).toHaveBeenCalledBefore(rooms.finishMatch);
        expect(roomEvents.notifyMatchChanged).toHaveBeenCalledOnce();
    });

    it('returns 410 without running the move when the match is already finished', async () => {
        const { service, rooms, matches, roomEvents } = setup(createTurnsState({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished }));
        const move = vi.fn();

        await expect(service.applyMove(game, ROOM_ID, identity, member, move)).rejects.toMatchObject({
            status: HttpStatus.GONE,
            response: { errorCode: ROOM_ERROR_CODES.matchFinished },
        });
        expect(move).not.toHaveBeenCalled();
        expect(matches.updateState).not.toHaveBeenCalled();
        expect(roomEvents.notifyMatchChanged).not.toHaveBeenCalled();
        expect(rooms.finishMatch).not.toHaveBeenCalled();
    });

    it('does not read or write the match if the room lock rejects the member', async () => {
        const { service, rooms, matches, roomEvents } = setup();
        const error = new ForbiddenException();
        rooms.lockMatchForMember.mockRejectedValue(error);

        await expect(service.applyMove(game, ROOM_ID, identity, member, vi.fn())).rejects.toBe(error);
        expect(matches.findState).not.toHaveBeenCalled();
        expect(matches.updateState).not.toHaveBeenCalled();
        expect(roomEvents.notifyMatchChanged).not.toHaveBeenCalled();
    });

    it('returns 404 if there is no match for the selected game', async () => {
        const { service, roomEvents } = setup(null);
        const move = vi.fn();

        await expect(service.applyMove(game, ROOM_ID, identity, member, move)).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
        expect(move).not.toHaveBeenCalled();
        expect(roomEvents.notifyMatchChanged).not.toHaveBeenCalled();
    });

    it('returns the current view without a write or notification for a no-op move', async () => {
        const state = createTurnsState();
        const { service, rooms, matches, roomEvents } = setup(state);

        await expect(service.applyMove(game, ROOM_ID, identity, member, (previous) => previous)).resolves.toEqual(game.toView(state, ANA));
        expect(matches.updateState).not.toHaveBeenCalled();
        expect(roomEvents.notifyMatchChanged).not.toHaveBeenCalled();
        expect(rooms.finishMatch).not.toHaveBeenCalled();
    });
});

describe('MatchStateService.findView', () => {
    it('returns each viewer only their own hand and mission', async () => {
        const state = createTurnsState({
            cards: { stock: ['ottawa'], hands: { [ANA]: ['alaska'], [BRUNO]: ['mexico'] } },
            missions: {
                [ANA]: { kind: 'territories', count: 18, minimumArmies: 2 },
                [BRUNO]: { kind: 'territories', count: 24, minimumArmies: 1 },
            },
        });
        const { service } = setup(state);

        for (const memberId of [ANA, BRUNO]) {
            const view = await service.findView(game, ROOM_ID, MATCH_ID, memberId);

            expect(view?.cards).toEqual({ stockCount: 1, hand: state.cards.hands[memberId] });
            expect(view?.mission).toEqual(state.missions[memberId]);
            expect(view).not.toHaveProperty('missions');
        }
    });
});
