import type { GameId } from '@ludora/contracts/games';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { GoneException, Injectable, NotFoundException } from '@nestjs/common';

import { RoomEventsPublisher } from '../../events/room-events.publisher.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import { ROOM_TRANSACTION_OPTIONS } from '../../rooms/room-transaction.js';
import { RoomsService } from '../../rooms/rooms.service.js';
import type { MatchMemberDto } from './match-requests.js';
import { RoomMatchRepository } from './room-match.repository.js';

type RevisionedState = { revision: number };

export type MatchGame<TState extends RevisionedState, TView> = {
    gameId: GameId;
    isFinished: (state: TState) => boolean;
    /** The state as one member may see it, without other players' hidden information. */
    toView: (state: TState, memberId: string) => TView;
};

@Injectable()
export class MatchStateService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly rooms: RoomsService,
        private readonly matches: RoomMatchRepository,
        private readonly roomEvents: RoomEventsPublisher,
    ) {}

    async create<TState extends RevisionedState, TView>(
        game: MatchGame<TState, TView>, roomId: string, matchId: string, state: TState, tx: Prisma.TransactionClient,
    ) {
        await this.matches.create(game.gameId, roomId, matchId, state, tx);
    }

    async findView<TState extends RevisionedState, TView>(game: MatchGame<TState, TView>, roomId: string, matchId: string, memberId: string) {
        const state = await this.matches.findState<TState>(game.gameId, roomId, matchId);

        return state ? game.toView(state, memberId) : null;
    }

    /**
     * Applies one move under the room lock and returns the acting member's view.
     * A move that returns the same state object changes nothing.
     */
    applyMove<TState extends RevisionedState, TView>(
        game: MatchGame<TState, TView>,
        roomId: string,
        identity: RoomMemberIdentity,
        member: MatchMemberDto,
        move: (state: TState) => TState,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockMatchForMember(roomId, identity, member, tx);
            const state = await this.matches.findState<TState>(game.gameId, room.id, member.matchId, tx);
            if (!state) throw new NotFoundException();

            if (game.isFinished(state)) {
                throw new GoneException('This match has finished.', { errorCode: ROOM_ERROR_CODES.matchFinished });
            }

            const next = move(state);
            if (next !== state) {
                await this.matches.updateState(room.id, member.matchId, next, tx);
                await this.roomEvents.notifyMatchChanged({ roomId: room.id, matchId: member.matchId, revision: next.revision }, tx);

                if (game.isFinished(next)) await this.rooms.finishMatch(room.id, member.matchId, tx);
            }

            return game.toView(next, member.memberId);
        }, ROOM_TRANSACTION_OPTIONS);
    }
}
