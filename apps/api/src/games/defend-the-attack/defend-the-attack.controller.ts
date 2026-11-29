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
import { DefendTheAttackService } from './defend-the-attack.service.js';
import {
    type GuestInitialPlacementDto,
    guestInitialPlacementSchema,
    type GuestOpeningColorDto,
    guestOpeningColorSchema,
    type GuestOpeningRollDto,
    guestOpeningRollSchema,
    type InitialPlacementDto,
    initialPlacementSchema,
    type OpeningColorDto,
    openingColorSchema,
    type OpeningRollDto,
    openingRollSchema,
} from './defend-the-attack-requests.js';

@Controller('rooms/:roomId/match')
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
    placeInitialReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: initialPlacementSchema }) data: InitialPlacementDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.placeInitialReinforcements(roomId, { userId }, data);
    }

    @Post('placement/guest')
    @UseGuards(RateLimitGuard)
    @HttpCode(HttpStatus.OK)
    @Header('Cache-Control', 'no-store')
    placeGuestInitialReinforcements(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: guestInitialPlacementSchema }) { guestCredential, ...data }: GuestInitialPlacementDto,
    ) {
        return this.game.placeInitialReinforcements(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
