import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import { THOUSAND_MATCH_PHASE, type ThousandMatchView } from '@ludora/contracts/games/thousand';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import type { RoomMatchSetup } from '../../rooms/room-moderation.service.js';
import type { MatchMemberDto } from '../shared/match-requests.js';
import { type MatchGame, MatchStateService } from '../shared/match-state.service.js';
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
} from './thousand-requests.js';

const THOUSAND_MATCH: MatchGame<ThousandMatchState, ThousandMatchView> = {
    gameId: THOUSAND_GAME_ID,
    isFinished: (state) => state.phase === THOUSAND_MATCH_PHASE.finished,
    toView: toThousandMatchView,
};

@Injectable()
export class ThousandService {
    constructor(private readonly matches: MatchStateService) {}

    createMatch({ roomId, matchId, players }: RoomMatchSetup, tx: Prisma.TransactionClient) {
        return this.matches.create(THOUSAND_MATCH, roomId, matchId, createThousandMatch(players), tx);
    }

    getForViewer(roomId: string, matchId: string, memberId: string) {
        return this.matches.findView(THOUSAND_MATCH, roomId, matchId, memberId);
    }

    drawForFirstPlayer(roomId: string, identity: RoomMemberIdentity, data: FirstPlayerDrawDto) {
        return this.applyMove(roomId, identity, data, (state) => recordFirstPlayerDraw(state, data.memberId, data.round));
    }

    drawCards(roomId: string, identity: RoomMemberIdentity, data: DrawCardsDto) {
        return this.applyMove(roomId, identity, data, (state) => drawCards(state, data.memberId, data.expectedRevision, data.source));
    }

    discardCard(roomId: string, identity: RoomMemberIdentity, data: DiscardCardDto) {
        return this.applyMove(roomId, identity, data, (state) => discardCard(state, data.memberId, data.expectedRevision, data.cardId));
    }

    layDownInitialMeld(roomId: string, identity: RoomMemberIdentity, data: InitialMeldDto) {
        return this.applyMove(roomId, identity, data,
            (state) => layDownInitialMeld(state, data.memberId, data.expectedRevision, data.groups));
    }

    layDownGroup(roomId: string, identity: RoomMemberIdentity, data: LayDownGroupDto) {
        return this.applyMove(roomId, identity, data,
            (state) => layDownGroup(state, data.memberId, data.expectedRevision, data.cardIds));
    }

    addToMeld(roomId: string, identity: RoomMemberIdentity, data: AddToMeldDto) {
        return this.applyMove(roomId, identity, data,
            (state) => addToMeld(state, data.memberId, data.expectedRevision, data.meldId, data.cardIds));
    }

    private applyMove(
        roomId: string,
        identity: RoomMemberIdentity,
        data: MatchMemberDto,
        move: (state: ThousandMatchState) => ThousandMatchState,
    ) {
        return this.matches.applyMove(THOUSAND_MATCH, roomId, identity, data, move);
    }
}
