import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import { THOUSAND_MATCH_PHASE } from '@ludora/contracts/games/thousand';
import { Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import type { RoomMatchSetup } from '../../rooms/room-moderation.service.js';
import { ROOM_TRANSACTION_OPTIONS } from '../../rooms/room-transaction.js';
import { RoomsService } from '../../rooms/rooms.service.js';
import { ThousandRepository } from './repositories/thousand.repository.js';
import { createThousandMatch, recordFirstPlayerDraw } from './rules/first-player-draw.js';
import { toThousandMatchView } from './rules/match-view.js';
import { addToMeld, layDownGroup, layDownInitialMeld } from './rules/melds.js';
import type { ThousandMatchState } from './rules/thousand-state.js';
import { discardCard, drawCards } from './rules/turns.js';
import type {
    AddToMeldDto,
    DiscardCardDto,
    DrawCardsDto,
    FirstPlayerDrawDto,
    InitialMeldDto,
    LayDownGroupDto,
    ThousandMatchMemberDto,
} from './thousand-requests.js';

@Injectable()
export class ThousandService {
    constructor(
        private readonly rooms: RoomsService,
        private readonly matches: ThousandRepository,
        private readonly prisma: PrismaService,
    ) {}

    async createMatch({ roomId, matchId, players }: RoomMatchSetup, tx: Prisma.TransactionClient) {
        await this.matches.create(roomId, matchId, createThousandMatch(players), tx);
    }

    async getForViewer(roomId: string, matchId: string, memberId: string) {
        const state = await this.matches.find(roomId, matchId);

        return state ? toThousandMatchView(state, memberId) : null;
    }

    drawForFirstPlayer(roomId: string, identity: RoomMemberIdentity, data: FirstPlayerDrawDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => recordFirstPlayerDraw(state, data.memberId, data.round));
    }

    drawCards(roomId: string, identity: RoomMemberIdentity, data: DrawCardsDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => drawCards(state, data.memberId, data.expectedRevision, data.source));
    }

    discardCard(roomId: string, identity: RoomMemberIdentity, data: DiscardCardDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => discardCard(state, data.memberId, data.expectedRevision, data.cardId));
    }

    layDownInitialMeld(roomId: string, identity: RoomMemberIdentity, data: InitialMeldDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => layDownInitialMeld(state, data.memberId, data.expectedRevision, data.groups));
    }

    layDownGroup(roomId: string, identity: RoomMemberIdentity, data: LayDownGroupDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => layDownGroup(state, data.memberId, data.expectedRevision, data.cardIds));
    }

    addToMeld(roomId: string, identity: RoomMemberIdentity, data: AddToMeldDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => addToMeld(state, data.memberId, data.expectedRevision, data.meldId, data.cardIds));
    }

    /** Applies one move under the room lock and returns the acting member's view. */
    private updateMatch(
        roomId: string,
        identity: RoomMemberIdentity,
        data: ThousandMatchMemberDto,
        update: (state: ThousandMatchState) => ThousandMatchState,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockMatchForMember(roomId, identity, data, tx);
            if (room.selectedGameId !== THOUSAND_GAME_ID) throw new NotFoundException();

            const state = await this.matches.find(room.id, data.matchId, tx);
            if (!state) throw new NotFoundException();

            const next = update(state);
            if (next !== state) {
                await this.matches.update(room.id, data.matchId, next, tx);

                if (state.phase !== THOUSAND_MATCH_PHASE.finished && next.phase === THOUSAND_MATCH_PHASE.finished) {
                    await this.rooms.finishMatch(room.id, data.matchId, tx);
                }
            }

            return toThousandMatchView(next, data.memberId);
        }, ROOM_TRANSACTION_OPTIONS);
    }
}
