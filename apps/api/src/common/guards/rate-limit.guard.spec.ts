import { randomUUID } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import { Throttle, ThrottlerStorageService } from '@nestjs/throttler';
import type { Request } from 'express';
import { vi } from 'vitest';

import { AuthController } from '../../auth/auth.controller.js';
import {
    ACCOUNT_RATE_LIMIT_CONFIG,
    AUTH_RATE_LIMIT_CONFIG,
    GUEST_NETWORK_RATE_LIMIT_CONFIG,
    RATE_LIMIT_CONFIG,
    ROOM_RATE_LIMIT_CONFIG,
} from '../../config/rate-limit.js';
import { HTTP_ERROR_NAMES, RATE_LIMIT_ERRORS } from '../constants/errors.js';
import { MILLISECONDS_PER_SECOND } from '../constants/time.js';
import { AccountRateLimit } from '../decorators/index.js';
import { TooManyRequestsException } from '../exceptions/too-many-requests.exception.js';
import { ClientIpService } from '../services/client-ip.service.js';
import { InternalRequestService } from '../services/internal-request.service.js';
import { RateLimitGuard } from './rate-limit.guard.js';

describe('RateLimitGuard', () => {
    let guard: RateLimitGuard;
    let storage: ThrottlerStorageService;
    let clientIpService: ClientIpService;
    let request: Request;
    let context: ExecutionContextHost;

    const clientIp = '203.0.113.10';
    const response = { header: vi.fn() };
    const { limit: loginLimit, blockDuration: loginBlockDurationMs } = AUTH_RATE_LIMIT_CONFIG.login;
    const loginBlockSeconds = loginBlockDurationMs / MILLISECONDS_PER_SECOND;

    function createContext(handler: keyof AuthController = 'login') {
        return new ExecutionContextHost(
            [request, response],
            AuthController,
            AuthController.prototype[handler],
        );
    }

    async function reachLimit(target = context, limit: number = loginLimit) {
        for (let attempt = 0; attempt < limit; attempt++) {
            await expect(guard.canActivate(target)).resolves.toBe(true);
        }
    }

    beforeEach(async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-10-31T12:00:00.000Z'));
        response.header.mockClear();

        // Only local configuration and an HTTP context are constructed: no DB or SMTP.
        const config = new ConfigService({
            INTERNAL_API_SECRET: 'a'.repeat(64),
            RENDER: 'false',
        });
        clientIpService = new ClientIpService(new InternalRequestService(config), config);
        storage = new ThrottlerStorageService();
        guard = new RateLimitGuard([RATE_LIMIT_CONFIG], storage, new Reflector(), clientIpService);
        await guard.onModuleInit();

        request = {
            headers: {},
            socket: { remoteAddress: clientIp },
        } as Request;
        context = createContext();
    });

    afterEach(() => {
        storage.onApplicationShutdown();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    describe('canActivate', () => {
        it.each(['login', 'register', 'verifyEmail', 'resendVerification', 'changePassword'] as const)(
            'should apply the endpoint policy for %s instead of the default policy',
            async (handler) => {
                const policy = AUTH_RATE_LIMIT_CONFIG[handler];
                const endpointContext = createContext(handler);

                await reachLimit(endpointContext, policy.limit);

                expect(response.header).toHaveBeenCalledWith('X-RateLimit-Remaining', 0);
                await expect(guard.canActivate(endpointContext)).rejects.toBeInstanceOf(TooManyRequestsException);
                expect(response.header).toHaveBeenCalledWith(
                    'Retry-After',
                    policy.blockDuration / MILLISECONDS_PER_SECOND,
                );
            },
        );

        it('should use the default policy for an endpoint without an override', async () => {
            const endpointContext = createContext('getMe');

            await reachLimit(endpointContext, RATE_LIMIT_CONFIG.limit);

            await expect(guard.canActivate(endpointContext)).rejects.toBeInstanceOf(TooManyRequestsException);
        });

        it('should return the error catalog, HTTP 429 and the wait in seconds without internal tracking data', async () => {
            await reachLimit();

            const rejection = guard.canActivate(context);

            await expect(rejection).rejects.toHaveProperty('status', HttpStatus.TOO_MANY_REQUESTS);
            await expect(rejection).rejects.toHaveProperty('response', {
                statusCode: HttpStatus.TOO_MANY_REQUESTS,
                error: HTTP_ERROR_NAMES.tooManyRequests,
                ...RATE_LIMIT_ERRORS.exceeded,
                retryAfterSeconds: loginBlockSeconds,
            });
            expect(response.header).toHaveBeenCalledWith('Retry-After', loginBlockSeconds);
        });

        it('should keep the client blocked until expiration and allow requests at the deadline', async () => {
            await reachLimit();
            await expect(guard.canActivate(context)).rejects.toBeInstanceOf(TooManyRequestsException);

            vi.advanceTimersByTime(loginBlockDurationMs - MILLISECONDS_PER_SECOND);

            await expect(guard.canActivate(context)).rejects.toHaveProperty('response.retryAfterSeconds', 1);
            expect(response.header).toHaveBeenCalledWith('Retry-After', 1);

            vi.advanceTimersByTime(MILLISECONDS_PER_SECOND);

            await expect(guard.canActivate(context)).resolves.toBe(true);
            expect(response.header).toHaveBeenCalledWith('X-RateLimit-Remaining', loginLimit - 1);
        });

        it('should not extend the block when the client keeps retrying', async () => {
            await reachLimit();
            await expect(guard.canActivate(context)).rejects.toBeInstanceOf(TooManyRequestsException);

            const halfBlockMs = loginBlockDurationMs / 2;
            vi.advanceTimersByTime(halfBlockMs);

            await expect(guard.canActivate(context)).rejects.toHaveProperty(
                'response.retryAfterSeconds',
                halfBlockMs / MILLISECONDS_PER_SECOND,
            );

            vi.advanceTimersByTime(halfBlockMs);

            await expect(guard.canActivate(context)).resolves.toBe(true);
        });

        it('should keep independent counters for different endpoints', async () => {
            await reachLimit();
            await expect(guard.canActivate(context)).rejects.toBeInstanceOf(TooManyRequestsException);

            await expect(guard.canActivate(createContext('register'))).resolves.toBe(true);
        });

        it('should use the resolved client IP and keep another client outside the block', async () => {
            await reachLimit();
            await expect(guard.canActivate(context)).rejects.toBeInstanceOf(TooManyRequestsException);
            const resolveIp = vi.spyOn(clientIpService, 'getClientIp').mockReturnValue('198.51.100.20');

            await expect(guard.canActivate(context)).resolves.toBe(true);

            expect(resolveIp).toHaveBeenCalledExactlyOnceWith(request);
        });

        it('should reject a missing client IP before accessing the rate limit storage', async () => {
            vi.spyOn(clientIpService, 'getClientIp').mockReturnValue(undefined);
            const increment = vi.spyOn(storage, 'increment');

            await expect(guard.canActivate(context)).rejects.toMatchObject({
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                response: {
                    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
                    ...RATE_LIMIT_ERRORS.clientIpUnavailable,
                },
            });
            expect(increment).not.toHaveBeenCalled();
        });
    });
});

// Mirrors the policies of real routes without depending on where each route lives.
class RateLimitedRoutes {
    @Throttle({ default: ROOM_RATE_LIMIT_CONFIG.polling })
    poll() { /* room polling */ }

    act() { /* room action with the default policy */ }

    @Throttle({ default: AUTH_RATE_LIMIT_CONFIG.login })
    @AccountRateLimit()
    login() { /* credential check */ }

    @Throttle({ default: AUTH_RATE_LIMIT_CONFIG.register })
    register() { /* account creation without the account limit */ }
}

describe('RateLimitGuard identity tracking', () => {
    let guard: RateLimitGuard;
    let storage: ThrottlerStorageService;

    const sharedIp = '203.0.113.10';
    const response = { header: vi.fn() };
    const pollingLimit = ROOM_RATE_LIMIT_CONFIG.polling.limit;

    function createContext(request: Request, handler: keyof RateLimitedRoutes) {
        return new ExecutionContextHost([request, response], RateLimitedRoutes, RateLimitedRoutes.prototype[handler]);
    }

    function createRequest(fields: { ip?: string; userId?: string; body?: Record<string, unknown> } = {}) {
        const { ip = sharedIp, userId, body } = fields;

        return {
            headers: {},
            socket: { remoteAddress: ip },
            body,
            ...(userId && { auth: { userId } }),
        } as unknown as Request;
    }

    /** Sends requests until one is rate limited and returns how many were allowed. */
    async function countAllowed(
        nextRequest: (attempt: number) => Request,
        handler: keyof RateLimitedRoutes,
        maxAttempts: number,
    ) {
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                await guard.canActivate(createContext(nextRequest(attempt), handler));
            } catch (error) {
                if (!(error instanceof TooManyRequestsException)) throw error;
                return attempt;
            }
        }

        return maxAttempts;
    }

    beforeEach(async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-11-29T12:00:00.000Z'));

        const config = new ConfigService({
            INTERNAL_API_SECRET: 'a'.repeat(64),
            RENDER: 'false',
        });
        storage = new ThrottlerStorageService();
        guard = new RateLimitGuard(
            [RATE_LIMIT_CONFIG, GUEST_NETWORK_RATE_LIMIT_CONFIG, ACCOUNT_RATE_LIMIT_CONFIG],
            storage,
            new Reflector(),
            new ClientIpService(new InternalRequestService(config), config),
        );
        await guard.onModuleInit();
    });

    afterEach(() => {
        storage.onApplicationShutdown();
        vi.useRealTimers();
    });

    it('gives each signed-in player on a shared network their own polling budget', async () => {
        await expect(
            countAllowed(() => createRequest({ userId: 'player-a' }), 'poll', pollingLimit + 1),
        ).resolves.toBe(pollingLimit);
        await expect(
            countAllowed(() => createRequest({ userId: 'player-b' }), 'poll', pollingLimit),
        ).resolves.toBe(pollingLimit);
    });

    it('keeps the default limit for actions counted per player', async () => {
        await expect(
            countAllowed(() => createRequest({ userId: 'host' }), 'act', RATE_LIMIT_CONFIG.limit + 1),
        ).resolves.toBe(RATE_LIMIT_CONFIG.limit);
    });

    it('counts room guests by credential so guests on one network do not share a budget', async () => {
        const guestA = randomUUID();
        const guestB = randomUUID();

        await expect(
            countAllowed(() => createRequest({ body: { guestCredential: guestA } }), 'poll', pollingLimit + 1),
        ).resolves.toBe(pollingLimit);
        await expect(
            countAllowed(() => createRequest({ body: { guestCredential: guestB } }), 'poll', pollingLimit),
        ).resolves.toBe(pollingLimit);
    });

    it('stops guests who rotate credentials at the per-network ceiling', async () => {
        const ceiling = GUEST_NETWORK_RATE_LIMIT_CONFIG.limit;

        await expect(
            countAllowed(() => createRequest({ body: { guestCredential: randomUUID() } }), 'poll', ceiling + 1),
        ).resolves.toBe(ceiling);
    });

    it('counts malformed guest credentials by client IP', async () => {
        await expect(
            countAllowed(() => createRequest({ body: { guestCredential: 'not-a-uuid' } }), 'poll', pollingLimit + 1),
        ).resolves.toBe(pollingLimit);
        await expect(
            countAllowed(() => createRequest({ body: { guestCredential: 'other' } }), 'poll', 1),
        ).resolves.toBe(0);
    });

    it('limits login attempts per normalized email across client IPs', async () => {
        const accountLimit = ACCOUNT_RATE_LIMIT_CONFIG.limit;
        const attemptFromNewIp = (attempt: number) => createRequest({
            ip: `198.51.100.${attempt + 1}`,
            body: { email: attempt % 2 === 0 ? 'victim@example.com' : '  Victim@Example.COM ' },
        });

        await expect(countAllowed(attemptFromNewIp, 'login', accountLimit + 1)).resolves.toBe(accountLimit);
        await expect(
            countAllowed(() => createRequest({ ip: '192.0.2.1', body: { email: 'other@example.com' } }), 'login', 1),
        ).resolves.toBe(1);
    });

    it('applies the account limit only to routes marked with AccountRateLimit', async () => {
        const accountLimit = ACCOUNT_RATE_LIMIT_CONFIG.limit;
        const registrationFromNewIp = (attempt: number) => createRequest({
            ip: `198.51.100.${attempt + 1}`,
            body: { email: 'victim@example.com' },
        });

        await expect(
            countAllowed(registrationFromNewIp, 'register', accountLimit + 1),
        ).resolves.toBe(accountLimit + 1);
    });
});
