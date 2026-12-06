import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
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
import { exchangeMatchCards } from './rules/card-exchange.js';
import { resolveAttack } from './rules/combat.js';
import { chooseOpeningColor, createOpening, recordOpeningRoll } from './rules/defend-the-attack-opening.js';
import { type DefendTheAttackMatchState, toDefendTheAttackMatchView } from './rules/match-cards.js';
import { dealMatchMissions, findMissionWinner, getMissionCandidates } from './rules/match-missions.js';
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
        await this.matches.create(roomId, matchId, createOpening(players), tx);
    }

    async getForViewer(roomId: string, matchId: string, memberId: string) {
        const match = await this.matches.findForViewer(roomId, matchId, memberId);

        return match && { state: toDefendTheAttackMatchView(match.opening, memberId), mission: match.mission };
    }

    chooseColor(roomId: string, identity: RoomMemberIdentity, data: OpeningColorDto) {
        return this.updateOpening(roomId, identity, data, async (opening, tx) => {
            const next = chooseOpeningColor(opening, data.memberId, data.color);

            if (next !== opening && next.eligibleMemberIds.length > 0) {
                await this.matches.createMissions(data.matchId, dealMatchMissions(next.players), tx);
            }

            return next;
        });
    }

    rollOpening(roomId: string, identity: RoomMemberIdentity, data: OpeningRollDto) {
        return this.updateOpening(roomId, identity, data,
            (opening) => recordOpeningRoll(opening, data.memberId, data.round));
    }

    placeReinforcements(roomId: string, identity: RoomMemberIdentity, data: ReinforcementPlacementDto) {
        return this.updateOpening(roomId, identity, data,
            (opening) => recordReinforcementPlacement(opening, data.memberId, data.expectedRevision, data.placements));
    }

    exchangeCards(roomId: string, identity: RoomMemberIdentity, data: CardExchangeDto) {
        return this.updateOpening(roomId, identity, data,
            (state) => exchangeMatchCards(state, data.memberId, data.expectedRevision, data.cardIds));
    }

    attack(roomId: string, identity: RoomMemberIdentity, data: AttackDto) {
        return this.updateOpening(roomId, identity, data,
            (state) => resolveAttack(state, data.memberId, data.expectedRevision, data));
    }

    endTurn(roomId: string, identity: RoomMemberIdentity, data: EndTurnDto) {
        return this.updateOpening(roomId, identity, data,
            (state) => advanceTurn(state, data.memberId, data.expectedRevision, data.moves));
    }

    startMovement(roomId: string, identity: RoomMemberIdentity, data: TurnRequestDto) {
        return this.updateOpening(roomId, identity, data,
            (state) => startArmyMovement(state, data.memberId, data.expectedRevision));
    }

    private updateOpening(
        roomId: string,
        identity: RoomMemberIdentity,
        data: MatchMemberDto,
        update: (opening: DefendTheAttackMatchState, tx: Prisma.TransactionClient) => DefendTheAttackMatchState | Promise<DefendTheAttackMatchState>,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockMatchForMember(roomId, identity, data, tx);
            if (room.selectedGameId !== DEFEND_THE_ATTACK_GAME_ID) throw new NotFoundException();

            const opening = await this.matches.findOpening(room.id, data.matchId, tx);
            if (!opening) throw new NotFoundException();

            if (opening.winner) {
                throw new GoneException('This match has finished.', { errorCode: ROOM_ERROR_CODES.matchFinished });
            }

            const updated = await update(opening, tx);
            const next = await this.checkMissionProgress(opening, updated, data, tx);
            if (next !== opening) {
                await this.matches.updateOpening(room.id, data.matchId, next, tx);

                if (next.winner || (opening.combat?.turnMemberId && next.combat?.turnMemberId === null)) {
                    await this.rooms.finishMatch(room.id, data.matchId, tx);
                }
            }

            return toDefendTheAttackMatchView(next, data.memberId);
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async checkMissionProgress(
        previous: DefendTheAttackMatchState, next: DefendTheAttackMatchState,
        { matchId, memberId }: MatchMemberDto, tx: Prisma.TransactionClient,
    ): Promise<DefendTheAttackMatchState> {
        const candidates = getMissionCandidates(previous, next, memberId);
        if (!candidates.length) return next;

        const missions = await this.matches.findMissions(matchId, tx);
        const winner = findMissionWinner(previous, next, candidates, missions);

        if (!winner || !next.combat) return next;

        return { ...next, winner, reinforcements: null, combat: { ...next.combat, turnMemberId: null } };
    }
}
