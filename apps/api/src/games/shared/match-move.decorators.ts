import { getGuestMovePath } from '@ludora/contracts/games';
import { applyDecorators, Header, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RateLimitGuard } from '../../common/guards/index.js';

const NO_STORE = ['Cache-Control', 'no-store'] as const;

/** A move sent by a signed-in member. */
export function MemberMove(path: string) {
    return applyDecorators(
        Post(path),
        UseGuards(JwtAuthGuard, RateLimitGuard),
        HttpCode(HttpStatus.OK),
        Header(...NO_STORE),
    );
}

/** The guest variant of a move, served under `<path>/guest`. Guests prove access with their credential in the body. */
export function GuestMove(path: string) {
    return applyDecorators(
        Post(getGuestMovePath(path)),
        UseGuards(RateLimitGuard),
        HttpCode(HttpStatus.OK),
        Header(...NO_STORE),
    );
}
