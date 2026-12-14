import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';

import { publicUser, sessionCredentials, transaction, user } from '../../../test/fixtures/auth-users.js';
import { API_OBSERVABILITY_EVENT } from '../../common/observability/request-observability.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { AuthSessionService } from './auth-session.service.js';

describe('AuthSessionService', () => {
    it('issues credentials bound to the created session with only public user fields', async () => {
        const sessionId = 'ecec41fa-b532-4cd3-9487-08dfadcd22ec';
        const sessions = { create: vi.fn<AuthSessionRepository['create']>().mockResolvedValue({ id: sessionId }) };
        const jwt = { signAsync: vi.fn().mockResolvedValue(sessionCredentials.accessToken) };
        const module = await Test.createTestingModule({
            providers: [
                AuthSessionService,
                { provide: AuthSessionRepository, useValue: sessions },
                { provide: PrismaService, useValue: {} },
                { provide: JwtService, useValue: jwt },
            ],
        }).compile();

        const service = module.get(AuthSessionService);
        await expect(service.create(user, transaction)).resolves.toEqual({
            accessToken: sessionCredentials.accessToken,
            refreshToken: expect.any(String),
            idleExpiresAt: expect.any(Date),
            absoluteExpiresAt: expect.any(Date),
            user: publicUser,
        });
        expect(sessions.create).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ userId: user.id, authVersion: user.authVersion }),
            transaction,
        );
        expect(jwt.signAsync).toHaveBeenCalledExactlyOnceWith({
            sub: user.id,
            sid: sessionId,
            authVersion: user.authVersion,
        });
    });

    describe('rotateRefreshToken', () => {
        type RotateCredentials = { rotateCredentials: (refreshToken: string) => Promise<typeof sessionCredentials | null> };

        async function setup(rotation: () => Promise<typeof sessionCredentials | null>) {
            const module = await Test.createTestingModule({
                providers: [
                    AuthSessionService,
                    { provide: AuthSessionRepository, useValue: {} },
                    { provide: PrismaService, useValue: {} },
                    { provide: JwtService, useValue: {} },
                ],
            }).compile();
            const service = module.get(AuthSessionService);
            vi.spyOn(service as unknown as RotateCredentials, 'rotateCredentials').mockImplementation(rotation);
            vi.spyOn(console, 'info').mockImplementation(() => undefined);

            return service;
        }

        function loggedOutcome() {
            const [line] = vi.mocked(console.info).mock.lastCall ?? [];
            return JSON.parse(String(line)) as { event: string; outcome: string };
        }

        afterEach(() => vi.restoreAllMocks());

        it('logs a renewal and returns the new credentials', async () => {
            const service = await setup(async () => sessionCredentials);

            await expect(service.rotateRefreshToken('refresh-token')).resolves.toBe(sessionCredentials);
            expect(loggedOutcome()).toMatchObject({ event: API_OBSERVABILITY_EVENT.refresh, outcome: 'renewed' });
        });

        it('logs a reused token whose session was revoked and rejects it', async () => {
            const service = await setup(async () => null);

            await expect(service.rotateRefreshToken('refresh-token')).rejects.toBeInstanceOf(UnauthorizedException);
            expect(loggedOutcome()).toMatchObject({ event: API_OBSERVABILITY_EVENT.refresh, outcome: 'reuse_revoked' });
        });

        it.each([
            ['already_rotated', new ConflictException()],
            ['invalid', new UnauthorizedException()],
            ['error', new Error('database unavailable')],
        ])('logs %s and rethrows the failure', async (outcome, failure) => {
            const service = await setup(() => Promise.reject(failure));

            await expect(service.rotateRefreshToken('refresh-token')).rejects.toBe(failure);
            expect(loggedOutcome()).toMatchObject({ event: API_OBSERVABILITY_EVENT.refresh, outcome });
        });
    });
});
