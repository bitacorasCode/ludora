import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { DEFEND_THE_ATTACK_MOVE_PATH } from '@ludora/contracts/games/defend-the-attack';
import { Body, Controller, Param, ParseUUIDPipe, Req } from '@nestjs/common';

import type { AuthenticatedRequest } from '../../auth/types/authenticated-request.js';
import { getGuestIdentity } from '../../rooms/room-member-identity.js';
import { GuestMove, MemberMove } from '../shared/match-move.decorators.js';
import { type GuestMoveDto, type MatchTurnDto, matchTurnSchema, withGuestAccess } from '../shared/match-requests.js';
import { getRoomMatchRoute } from '../shared/room-match-route.js';
import { DefendTheAttackService } from './defend-the-attack.service.js';
import {
    type AttackDto,
    attackSchema,
    type CardExchangeDto,
    cardExchangeSchema,
    type EndTurnDto,
    endTurnSchema,
    type OpeningColorDto,
    openingColorSchema,
    type OpeningRollDto,
    openingRollSchema,
    type ReinforcementPlacementDto,
    reinforcementPlacementSchema,
} from './defend-the-attack-requests.js';

@Controller(getRoomMatchRoute(DEFEND_THE_ATTACK_GAME_ID))
export class DefendTheAttackController {
    constructor(private readonly game: DefendTheAttackService) {}

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.chooseColor)
    chooseColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingColorSchema }) data: OpeningColorDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.chooseColor(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.chooseColor)
    chooseGuestColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(openingColorSchema) }) { guestCredential, ...data }: GuestMoveDto<OpeningColorDto>,
    ) {
        return this.game.chooseColor(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.rollOpeningDie)
    rollOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingRollSchema }) data: OpeningRollDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.rollOpening(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.rollOpeningDie)
    rollGuestOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(openingRollSchema) }) { guestCredential, ...data }: GuestMoveDto<OpeningRollDto>,
    ) {
        return this.game.rollOpening(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements)
    placeReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: reinforcementPlacementSchema }) data: ReinforcementPlacementDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.placeReinforcements(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.placeReinforcements)
    placeGuestReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(reinforcementPlacementSchema) })
        { guestCredential, ...data }: GuestMoveDto<ReinforcementPlacementDto>,
    ) {
        return this.game.placeReinforcements(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.exchangeCards)
    exchangeCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: cardExchangeSchema }) data: CardExchangeDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.exchangeCards(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.exchangeCards)
    exchangeGuestCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(cardExchangeSchema) }) { guestCredential, ...data }: GuestMoveDto<CardExchangeDto>,
    ) {
        return this.game.exchangeCards(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.attack)
    attack(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: attackSchema }) data: AttackDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.attack(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.attack)
    guestAttack(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(attackSchema) }) { guestCredential, ...data }: GuestMoveDto<AttackDto>,
    ) {
        return this.game.attack(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.endTurn)
    endTurn(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: endTurnSchema }) data: EndTurnDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.endTurn(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.endTurn)
    guestEndTurn(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(endTurnSchema) }) { guestCredential, ...data }: GuestMoveDto<EndTurnDto>,
    ) {
        return this.game.endTurn(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(DEFEND_THE_ATTACK_MOVE_PATH.startArmyMovement)
    startMovement(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: matchTurnSchema }) data: MatchTurnDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.startMovement(roomId, { userId }, data);
    }

    @GuestMove(DEFEND_THE_ATTACK_MOVE_PATH.startArmyMovement)
    guestStartMovement(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(matchTurnSchema) }) { guestCredential, ...data }: GuestMoveDto<MatchTurnDto>,
    ) {
        return this.game.startMovement(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
