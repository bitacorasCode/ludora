import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import { THOUSAND_MOVE_PATH } from '@ludora/contracts/games/thousand';
import { Body, Controller, Param, ParseUUIDPipe, Req } from '@nestjs/common';

import type { AuthenticatedRequest } from '../../auth/types/authenticated-request.js';
import { getGuestIdentity } from '../../rooms/room-member-identity.js';
import { GuestMove, MemberMove } from '../shared/match-move.decorators.js';
import { type GuestMoveDto, withGuestAccess } from '../shared/match-requests.js';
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
    type InitialMeldDto,
    initialMeldSchema,
    type LayDownGroupDto,
    layDownGroupSchema,
} from './thousand-requests.js';

@Controller(getRoomMatchRoute(THOUSAND_GAME_ID))
export class ThousandController {
    constructor(private readonly game: ThousandService) {}

    @MemberMove(THOUSAND_MOVE_PATH.firstPlayerDraw)
    drawForFirstPlayer(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: firstPlayerDrawSchema }) data: FirstPlayerDrawDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.drawForFirstPlayer(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.firstPlayerDraw)
    guestDrawForFirstPlayer(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(firstPlayerDrawSchema) }) { guestCredential, ...data }: GuestMoveDto<FirstPlayerDrawDto>,
    ) {
        return this.game.drawForFirstPlayer(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(THOUSAND_MOVE_PATH.draw)
    drawCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: drawCardsSchema }) data: DrawCardsDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.drawCards(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.draw)
    guestDrawCards(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(drawCardsSchema) }) { guestCredential, ...data }: GuestMoveDto<DrawCardsDto>,
    ) {
        return this.game.drawCards(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(THOUSAND_MOVE_PATH.discard)
    discardCard(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: discardCardSchema }) data: DiscardCardDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.discardCard(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.discard)
    guestDiscardCard(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(discardCardSchema) }) { guestCredential, ...data }: GuestMoveDto<DiscardCardDto>,
    ) {
        return this.game.discardCard(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(THOUSAND_MOVE_PATH.layDownInitial)
    layDownInitialMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: initialMeldSchema }) data: InitialMeldDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.layDownInitialMeld(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.layDownInitial)
    guestLayDownInitialMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(initialMeldSchema) }) { guestCredential, ...data }: GuestMoveDto<InitialMeldDto>,
    ) {
        return this.game.layDownInitialMeld(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(THOUSAND_MOVE_PATH.layDownGroup)
    layDownGroup(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: layDownGroupSchema }) data: LayDownGroupDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.layDownGroup(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.layDownGroup)
    guestLayDownGroup(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(layDownGroupSchema) }) { guestCredential, ...data }: GuestMoveDto<LayDownGroupDto>,
    ) {
        return this.game.layDownGroup(roomId, getGuestIdentity(roomId, guestCredential), data);
    }

    @MemberMove(THOUSAND_MOVE_PATH.addToMeld)
    addToMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: addToMeldSchema }) data: AddToMeldDto,
        @Req() { auth: { userId } }: AuthenticatedRequest,
    ) {
        return this.game.addToMeld(roomId, { userId }, data);
    }

    @GuestMove(THOUSAND_MOVE_PATH.addToMeld)
    guestAddToMeld(
        @Param('roomId', ParseUUIDPipe) roomId: string,
        @Body({ schema: withGuestAccess(addToMeldSchema) }) { guestCredential, ...data }: GuestMoveDto<AddToMeldDto>,
    ) {
        return this.game.addToMeld(roomId, getGuestIdentity(roomId, guestCredential), data);
    }
}
