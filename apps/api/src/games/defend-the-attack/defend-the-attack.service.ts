import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { DEFEND_THE_ATTACK_MATCH_PHASE, type DefendTheAttackMatchView } from '@ludora/contracts/games/defend-the-attack';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import type { RoomMemberIdentity } from '../../rooms/room-member-identity.js';
import type { RoomMatchSetup } from '../../rooms/room-moderation.service.js';
import type { MatchMemberDto, MatchTurnDto } from '../shared/match-requests.js';
import { type MatchGame, MatchStateService } from '../shared/match-state.service.js';
import type {
    AttackDto, CardExchangeDto, EndTurnDto, OpeningColorDto, OpeningRollDto, ReinforcementPlacementDto,
} from './defend-the-attack-requests.js';
import { exchangeCards } from './rules/card-exchange.js';
import { resolveAttack } from './rules/combat.js';
import { type DefendTheAttackMatchState, toDefendTheAttackMatchView } from './rules/match-state.js';
import { applyVictory } from './rules/missions.js';
import { chooseColor, createDefendTheAttackMatch, recordOpeningRoll } from './rules/opening.js';
import { recordReinforcementPlacement } from './rules/reinforcement-placement.js';
import { advanceTurn, startArmyMovement } from './rules/turns.js';

const DEFEND_THE_ATTACK_MATCH: MatchGame<DefendTheAttackMatchState, DefendTheAttackMatchView> = {
    gameId: DEFEND_THE_ATTACK_GAME_ID,
    isFinished: (state) => state.phase === DEFEND_THE_ATTACK_MATCH_PHASE.finished,
    toView: toDefendTheAttackMatchView,
};

@Injectable()
export class DefendTheAttackService {
    constructor(private readonly matches: MatchStateService) {}

    createMatch({ roomId, matchId, players }: RoomMatchSetup, tx: Prisma.TransactionClient) {
        return this.matches.create(DEFEND_THE_ATTACK_MATCH, roomId, matchId, createDefendTheAttackMatch(players), tx);
    }

    getForViewer(roomId: string, matchId: string, memberId: string) {
        return this.matches.findView(DEFEND_THE_ATTACK_MATCH, roomId, matchId, memberId);
    }

    chooseColor(roomId: string, identity: RoomMemberIdentity, data: OpeningColorDto) {
        return this.applyMove(roomId, identity, data, (state) => chooseColor(state, data.memberId, data.color));
    }

    rollOpening(roomId: string, identity: RoomMemberIdentity, data: OpeningRollDto) {
        return this.applyMove(roomId, identity, data, (state) => recordOpeningRoll(state, data.memberId, data.round));
    }

    placeReinforcements(roomId: string, identity: RoomMemberIdentity, data: ReinforcementPlacementDto) {
        return this.applyMove(roomId, identity, data,
            (state) => recordReinforcementPlacement(state, data.memberId, data.expectedRevision, data.placements));
    }

    exchangeCards(roomId: string, identity: RoomMemberIdentity, data: CardExchangeDto) {
        return this.applyMove(roomId, identity, data,
            (state) => exchangeCards(state, data.memberId, data.expectedRevision, data.cardIds));
    }

    attack(roomId: string, identity: RoomMemberIdentity, data: AttackDto) {
        return this.applyMove(roomId, identity, data, (state) => resolveAttack(state, data.memberId, data.expectedRevision, data));
    }

    endTurn(roomId: string, identity: RoomMemberIdentity, data: EndTurnDto) {
        return this.applyMove(roomId, identity, data, (state) => advanceTurn(state, data.memberId, data.expectedRevision, data.moves));
    }

    startMovement(roomId: string, identity: RoomMemberIdentity, data: MatchTurnDto) {
        return this.applyMove(roomId, identity, data, (state) => startArmyMovement(state, data.memberId, data.expectedRevision));
    }

    /** Every move can complete a mission and every attack can conquer the map, so each one is followed by the victory check. */
    private applyMove(
        roomId: string,
        identity: RoomMemberIdentity,
        data: MatchMemberDto,
        move: (state: DefendTheAttackMatchState) => DefendTheAttackMatchState,
    ) {
        return this.matches.applyMove(DEFEND_THE_ATTACK_MATCH, roomId, identity, data,
            (state) => applyVictory(state, move(state), data.memberId));
    }
}
