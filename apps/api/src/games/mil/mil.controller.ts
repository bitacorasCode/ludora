import { MIL_GAME_ID } from '@ludora/contracts/games';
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
import { MilService } from './mil.service.js';
import {
    type DiscardCardDto,
    discardCardSchema,
    type DrawCardsDto,
    drawCardsSchema,
    type FirstPlayerDrawDto,
    firstPlayerDrawSchema,
    type GuestDiscardCardDto,
    guestDiscardCardSchema,
    type GuestDrawCardsDto,
    guestDrawCardsSchema,
    type GuestFirstPlayerDrawDto,
    guestFirstPlayerDrawSchema,
} from './mil-requests.js';

@Controller(getRoomMatchRoute(MIL_GAME_ID))
export class MilController {
    constructor(private readonly game: MilService) {}

    @Post('first-player')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    drawForFirstPlayer(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: firstPlayerDrawSchema }) data: FirstPlayerDrawDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.drawForFirstPlayer(roomId, { userId }, data);
    }

    @Post('first-player/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestDrawForFirstPlayer(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestFirstPlayerDrawSchema }) { guestCredential, ...data }: GuestFirstPlayerDrawDto,
    ) {
        return this.game.drawForFirstPlayer(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('draw')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    drawCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: drawCardsSchema }) data: DrawCardsDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.drawCards(roomId, { userId }, data);
    }

    @Post('draw/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestDrawCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestDrawCardsSchema }) { guestCredential, ...data }: GuestDrawCardsDto,
    ) {
        return this.game.drawCards(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('discard')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    discardCard(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: discardCardSchema }) data: DiscardCardDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.discardCard(roomId, { userId }, data);
    }

    @Post('discard/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestDiscardCard(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestDiscardCardSchema }) { guestCredential, ...data }: GuestDiscardCardDto,
    ) {
        return this.game.discardCard(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
