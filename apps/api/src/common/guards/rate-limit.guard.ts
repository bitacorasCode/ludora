import { normalizeEmail } from '@ludora/contracts/auth';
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
import { ACCOUNT_RATE_LIMIT_KEY } from '../decorators/index.js';
import { TooManyRequestsException } from '../exceptions/too-many-requests.exception.js';
import { ClientIpService } from '../services/index.js';

const RATE_LIMIT_TRACKER_PREFIX = {
    user: 'user',
    guest: 'guest',
    account: 'account',
} as const;

// Room guests identify themselves with this body field; Next forwards it from an
// httpOnly cookie. Guards run before validation pipes, so the format is checked here.
const roomGuestCredentialSchema = z.uuidv4();

// Account-limited routes identify the account by email; the DTO rejects invalid input later.
const accountEmailSchema = z.string().overwrite(normalizeEmail).pipe(z.email());

function readBodyField<T>(request: Request, field: string, schema: z.ZodType<T>): T | undefined {
    const body: unknown = request.body;

    if (typeof body !== 'object' || body === null || !(field in body)) {
        return undefined;
    }

    const result = schema.safeParse((body as Record<string, unknown>)[field]);

    return result.success ? result.data : undefined;
}

function getRoomGuestCredential(request: Request): string | undefined {
    return readBodyField(request, 'guestCredential', roomGuestCredentialSchema);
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
        switch (requestProps.throttler.name) {
            case RATE_LIMIT_THROTTLER_NAMES.guestNetwork:
                return this.handleGuestNetworkRequest(requestProps);
            case RATE_LIMIT_THROTTLER_NAMES.account:
                return this.handleAccountRequest(requestProps);
            default:
                return super.handleRequest(requestProps);
        }
    }

    /** Per-IP ceiling that only applies to requests identified by a room guest credential. */
    private handleGuestNetworkRequest(requestProps: ThrottlerRequest): Promise<boolean> {
        const { req } = this.getRequestResponse(requestProps.context);

        if (!getRoomGuestCredential(req as Request)) {
            return Promise.resolve(true);
        }

        return super.handleRequest({
            ...requestProps,
            getTracker: (request) => this.getNetworkTracker(request as Request),
        });
    }

    /** Per-account ceiling that only applies to routes marked with AccountRateLimit. */
    private handleAccountRequest(requestProps: ThrottlerRequest): Promise<boolean> {
        const { context } = requestProps;
        const isAccountLimited = this.reflector.getAllAndOverride<boolean>(
            ACCOUNT_RATE_LIMIT_KEY,
            [context.getHandler(), context.getClass()],
        );
        const { req } = this.getRequestResponse(context);
        const email = isAccountLimited
            ? readBodyField(req as Request, 'email', accountEmailSchema)
            : undefined;

        if (!email) {
            return Promise.resolve(true);
        }

        return super.handleRequest({
            ...requestProps,
            getTracker: () => Promise.resolve(`${RATE_LIMIT_TRACKER_PREFIX.account}:${email}`),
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
