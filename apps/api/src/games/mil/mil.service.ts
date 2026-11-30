import { MIL_GAME_ID } from '@ludora/contracts/games';
import { Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import type { RoomMatchSetup } from '../../rooms/room-moderation.service.js';
import { ROOM_TRANSACTION_OPTIONS } from '../../rooms/room-transaction.js';
import { RoomsService } from '../../rooms/rooms.service.js';
import type { DiscardCardDto, DrawCardsDto, FirstPlayerDrawDto, MilMatchMemberDto } from './mil-requests.js';
import { MilRepository } from './repositories/mil.repository.js';
import { createMilMatch, recordFirstPlayerDraw } from './rules/first-player-draw.js';
import { toMilMatchView } from './rules/match-view.js';
import type { MilMatchState } from './rules/mil-state.js';
import { discardCard, drawCards } from './rules/turns.js';

@Injectable()
export class MilService {
    constructor(
        private readonly rooms: RoomsService,
        private readonly matches: MilRepository,
        private readonly prisma: PrismaService,
    ) {}

    async createMatch({ roomId, matchId, players }: RoomMatchSetup, tx: Prisma.TransactionClient) {
        await this.matches.create(roomId, matchId, createMilMatch(players), tx);
    }

    async getForViewer(roomId: string, matchId: string, memberId: string) {
        const state = await this.matches.find(roomId, matchId);

        return state ? toMilMatchView(state, memberId) : null;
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

    /** Applies one move under the room lock and returns the acting member's view. */
    private updateMatch(
        roomId: string,
        identity: RoomMemberIdentity,
        data: MilMatchMemberDto,
        update: (state: MilMatchState) => MilMatchState,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockMatchForMember(roomId, identity, data, tx);
            if (room.selectedGameId !== MIL_GAME_ID) throw new NotFoundException();

            const state = await this.matches.find(room.id, data.matchId, tx);
            if (!state) throw new NotFoundException();

            const next = update(state);
            if (next !== state) await this.matches.update(room.id, data.matchId, next, tx);

            return toMilMatchView(next, data.memberId);
        }, ROOM_TRANSACTION_OPTIONS);
    }
}
