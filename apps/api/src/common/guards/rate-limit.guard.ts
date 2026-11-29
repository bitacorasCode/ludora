import {
    type ExecutionContext,
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
    InjectThrottlerOptions,
    InjectThrottlerStorage,
    ThrottlerGuard,
    type ThrottlerLimitDetail,
    type ThrottlerModuleOptions,
    type ThrottlerRequest,
    type ThrottlerStorage,
} from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';

import type { AuthenticatedRequest } from '../../auth/types/authenticated-request.js';
import { RATE_LIMIT_THROTTLER_NAMES } from '../../config/rate-limit.js';
import { RATE_LIMIT_ERRORS } from '../constants/index.js';
import { TooManyRequestsException } from '../exceptions/too-many-requests.exception.js';
import { ClientIpService } from '../services/index.js';

const RATE_LIMIT_TRACKER_PREFIX = {
    user: 'user',
    guest: 'guest',
} as const;

// Room guests identify themselves with this body field; Next forwards it from an
// httpOnly cookie. Guards run before validation pipes, so the format is checked here.
const roomGuestCredentialSchema = z.uuidv4();

function getRoomGuestCredential(request: Request): string | undefined {
    const body: unknown = request.body;

    if (typeof body !== 'object' || body === null || !('guestCredential' in body)) {
        return undefined;
    }

    const result = roomGuestCredentialSchema.safeParse(body.guestCredential);

    return result.success ? result.data : undefined;
}

/**
 * Counts requests per account or room guest when the request identifies one, so
 * players sharing a network keep separate budgets, and per client IP otherwise.
 * Place it after JwtAuthGuard on routes that should count per account. Throttler
 * keys are SHA-256 hashes, so guest credentials are never stored in plain text.
 */
@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
    constructor(
        @InjectThrottlerOptions()
        options: ThrottlerModuleOptions,
        @InjectThrottlerStorage()
        storage: ThrottlerStorage,
        reflector: Reflector,
        private readonly clientIpService: ClientIpService,
    ) {
        super(options, storage, reflector);
    }

    protected override getTracker(request: Request): Promise<string> {
        const userId = (request as Partial<AuthenticatedRequest>).auth?.userId;

        if (userId) {
            return Promise.resolve(`${RATE_LIMIT_TRACKER_PREFIX.user}:${userId}`);
        }

        const guestCredential = getRoomGuestCredential(request);

        if (guestCredential) {
            return Promise.resolve(`${RATE_LIMIT_TRACKER_PREFIX.guest}:${guestCredential}`);
        }

        return this.getNetworkTracker(request);
    }

    protected override handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
        if (requestProps.throttler.name !== RATE_LIMIT_THROTTLER_NAMES.guestNetwork) {
            return super.handleRequest(requestProps);
        }

        const { req } = this.getRequestResponse(requestProps.context);

        if (!getRoomGuestCredential(req as Request)) {
            return Promise.resolve(true);
        }

        return super.handleRequest({
            ...requestProps,
            getTracker: (request) => this.getNetworkTracker(request as Request),
        });
    }

    protected override async throwThrottlingException(
        _context: ExecutionContext,
        { timeToBlockExpire }: ThrottlerLimitDetail,
    ): Promise<void> {
        const { message, errorCode } = RATE_LIMIT_ERRORS.exceeded;

        throw new TooManyRequestsException(message, {
            errorCode,
            retryAfterSeconds: timeToBlockExpire,
        });
    }

    private getNetworkTracker(request: Request): Promise<string> {
        const clientIp = this.clientIpService.getClientIp(request);

        if (!clientIp) {
            const { message, errorCode } =
                RATE_LIMIT_ERRORS.clientIpUnavailable;

            throw new InternalServerErrorException(message, {
                errorCode,
            });
        }

        return super.getTracker({ ip: clientIp });
    }
}
