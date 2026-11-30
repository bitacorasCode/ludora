import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import {
    Body,
    Controller,
    Header,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../../auth/types/authenticated-request.js';
import { RateLimitGuard } from '../../common/guards/index.js';
import { getGuestIdentity } from '../../rooms/room-member-identity.js';
import { getRoomMatchRoute } from '../shared/room-match-route.js';
import { DefendTheAttackService } from './defend-the-attack.service.js';
import {
    type AttackDto,
    attackSchema,
    type EndTurnDto,
    endTurnSchema,
    type GuestAttackDto,
    guestAttackSchema,
    type GuestEndTurnDto,
    guestEndTurnSchema,
    type GuestOpeningColorDto,
    guestOpeningColorSchema,
    type GuestOpeningRollDto,
    guestOpeningRollSchema,
    type GuestReinforcementPlacementDto,
    guestReinforcementPlacementSchema,
    type GuestTurnRequestDto,
    guestTurnRequestSchema,
    type OpeningColorDto,
    openingColorSchema,
    type OpeningRollDto,
    openingRollSchema,
    type ReinforcementPlacementDto,
    reinforcementPlacementSchema,
    type TurnRequestDto,
    turnRequestSchema,
} from './defend-the-attack-requests.js';

@Controller(getRoomMatchRoute(DEFEND_THE_ATTACK_GAME_ID))
export class DefendTheAttackController {
    constructor(private readonly game: DefendTheAttackService) {}

    @Post('color')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    chooseColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingColorSchema }) data: OpeningColorDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.chooseColor(roomId, { userId }, data);
    }

    @Post('color/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    chooseGuestColor(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestOpeningColorSchema }) { guestCredential, ...data }: GuestOpeningColorDto,
    ) {
        return this.game.chooseColor(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('roll')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    rollOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: openingRollSchema }) data: OpeningRollDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.rollOpening(roomId, { userId }, data);
    }

    @Post('roll/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    rollGuestOpening(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestOpeningRollSchema }) { guestCredential, ...data }: GuestOpeningRollDto,
    ) {
        return this.game.rollOpening(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('placement')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    placeReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: reinforcementPlacementSchema }) data: ReinforcementPlacementDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.placeReinforcements(roomId, { userId }, data);
    }

    @Post('placement/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    placeGuestReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestReinforcementPlacementSchema }) { guestCredential, ...data }: GuestReinforcementPlacementDto,
    ) {
        return this.game.placeReinforcements(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('attack')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    attack(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: attackSchema }) data: AttackDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.attack(roomId, { userId }, data);
    }

    @Post('attack/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestAttack(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestAttackSchema }) { guestCredential, ...data }: GuestAttackDto,
    ) {
        return this.game.attack(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('turn/end')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    endTurn(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: endTurnSchema }) data: EndTurnDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.endTurn(roomId, { userId }, data);
    }

    @Post('turn/end/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestEndTurn(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestEndTurnSchema }) { guestCredential, ...data }: GuestEndTurnDto,
    ) {
        return this.game.endTurn(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('turn/movement')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    startMovement(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: turnRequestSchema }) data: TurnRequestDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.startMovement(roomId, { userId }, data);
    }

    @Post('turn/movement/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestStartMovement(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestTurnRequestSchema }) { guestCredential, ...data }: GuestTurnRequestDto,
    ) {
        return this.game.startMovement(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
