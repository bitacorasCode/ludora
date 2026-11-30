import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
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
import { ThousandService } from './thousand.service.js';
import {
    type AddToMeldDto,
    addToMeldSchema,
    type DiscardCardDto,
    discardCardSchema,
    type DrawCardsDto,
    drawCardsSchema,
    type FirstPlayerDrawDto,
    firstPlayerDrawSchema,
    type GuestAddToMeldDto,
    guestAddToMeldSchema,
    type GuestDiscardCardDto,
    guestDiscardCardSchema,
    type GuestDrawCardsDto,
    guestDrawCardsSchema,
    type GuestFirstPlayerDrawDto,
    guestFirstPlayerDrawSchema,
    type GuestInitialMeldDto,
    guestInitialMeldSchema,
    type GuestLayDownGroupDto,
    guestLayDownGroupSchema,
    type InitialMeldDto,
    initialMeldSchema,
    type LayDownGroupDto,
    layDownGroupSchema,
} from './thousand-requests.js';

@Controller(getRoomMatchRoute(THOUSAND_GAME_ID))
export class ThousandController {
    constructor(private readonly game: ThousandService) {}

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

    @Post('meld/initial')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    layDownInitialMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: initialMeldSchema }) data: InitialMeldDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.layDownInitialMeld(roomId, { userId }, data);
    }

    @Post('meld/initial/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestLayDownInitialMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestInitialMeldSchema }) { guestCredential, ...data }: GuestInitialMeldDto,
    ) {
        return this.game.layDownInitialMeld(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('meld/group')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    layDownGroup(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: layDownGroupSchema }) data: LayDownGroupDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.layDownGroup(roomId, { userId }, data);
    }

    @Post('meld/group/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestLayDownGroup(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestLayDownGroupSchema }) { guestCredential, ...data }: GuestLayDownGroupDto,
    ) {
        return this.game.layDownGroup(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @Post('meld/add')
    @UseGuards(JwtAuthGuard, RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    addToMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: addToMeldSchema }) data: AddToMeldDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.addToMeld(roomId, { userId }, data);
    }

    @Post('meld/add/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    guestAddToMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestAddToMeldSchema }) { guestCredential, ...data }: GuestAddToMeldDto,
    ) {
        return this.game.addToMeld(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
