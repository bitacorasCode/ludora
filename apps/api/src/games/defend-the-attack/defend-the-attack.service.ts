import { DEFEND_THE_ATTACK_MATCH_PHASE } from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { GoneException, Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import type { RoomMatchSetup } from '../../rooms/room-moderation.service.js';
import { ROOM_TRANSACTION_OPTIONS } from '../../rooms/room-transaction.js';
import { RoomsService } from '../../rooms/rooms.service.js';
import type {
    AttackDto, CardExchangeDto, EndTurnDto, MatchMemberDto, OpeningColorDto, OpeningRollDto, ReinforcementPlacementDto, TurnRequestDto,
} from './defend-the-attack-requests.js';
import { DefendTheAttackRepository } from './repositories/defend-the-attack.repository.js';
import { exchangeCards } from './rules/card-exchange.js';
import { resolveAttack } from './rules/combat.js';
import { type DefendTheAttackMatchState, toDefendTheAttackMatchView } from './rules/match-state.js';
import { applyMissionVictory } from './rules/missions.js';
import { chooseColor, createDefendTheAttackMatch, recordOpeningRoll } from './rules/opening.js';
import { recordReinforcementPlacement } from './rules/reinforcement-placement.js';
import { advanceTurn, startArmyMovement } from './rules/turns.js';

@Injectable()
export class DefendTheAttackService {
    constructor(
        private readonly rooms: RoomsService,
        private readonly matches: DefendTheAttackRepository,
        private readonly prisma: PrismaService,
    ) {}

    async createMatch({ roomId, matchId, players }: RoomMatchSetup, tx: Prisma.TransactionClient) {
        await this.matches.create(roomId, matchId, createDefendTheAttackMatch(players), tx);
    }

    async getForViewer(roomId: string, matchId: string, memberId: string) {
        const state = await this.matches.find(roomId, matchId);

        return state ? toDefendTheAttackMatchView(state, memberId) : null;
    }

    chooseColor(roomId: string, identity: RoomMemberIdentity, data: OpeningColorDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => chooseColor(state, data.memberId, data.color));
    }

    rollOpening(roomId: string, identity: RoomMemberIdentity, data: OpeningRollDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => recordOpeningRoll(state, data.memberId, data.round));
    }

    placeReinforcements(roomId: string, identity: RoomMemberIdentity, data: ReinforcementPlacementDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => recordReinforcementPlacement(state, data.memberId, data.expectedRevision, data.placements));
    }

    exchangeCards(roomId: string, identity: RoomMemberIdentity, data: CardExchangeDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => exchangeCards(state, data.memberId, data.expectedRevision, data.cardIds));
    }

    attack(roomId: string, identity: RoomMemberIdentity, data: AttackDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => resolveAttack(state, data.memberId, data.expectedRevision, data));
    }

    endTurn(roomId: string, identity: RoomMemberIdentity, data: EndTurnDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => advanceTurn(state, data.memberId, data.expectedRevision, data.moves));
    }

    startMovement(roomId: string, identity: RoomMemberIdentity, data: TurnRequestDto) {
        return this.updateMatch(roomId, identity, data,
            (state) => startArmyMovement(state, data.memberId, data.expectedRevision));
    }

    /** Applies one move under the room lock, checks missions, and returns the acting member's view. */
    private updateMatch(
        roomId: string,
        identity: RoomMemberIdentity,
        data: MatchMemberDto,
        update: (state: DefendTheAttackMatchState) => DefendTheAttackMatchState,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockMatchForMember(roomId, identity, data, tx);
            const state = await this.matches.find(room.id, data.matchId, tx);
            if (!state) throw new NotFoundException();

            if (state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.finished) {
                throw new GoneException('This match has finished.', { errorCode: ROOM_ERROR_CODES.matchFinished });
            }

            const next = applyMissionVictory(state, update(state), data.memberId);
            if (next !== state) {
                await this.matches.update(room.id, data.matchId, next, tx);

                if (next.phase === DEFEND_THE_ATTACK_MATCH_PHASE.finished) {
                    await this.rooms.finishMatch(room.id, data.matchId, tx);
                }
            }

            return toDefendTheAttackMatchView(next, data.memberId);
        }, ROOM_TRANSACTION_OPTIONS);
    }
}
