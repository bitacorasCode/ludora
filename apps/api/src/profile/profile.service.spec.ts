import { vi } from 'vitest';

import { AUTH_ERRORS } from '../auth/constants/auth-errors.js';
import { ProfileService } from './profile.service.js';
import type { ProfileRepository } from './repositories/profile.repository.js';

const userId = '2f6d9c1a-8b3e-4a7f-9c2d-5e1b0a4f3d78';
const otherUserId = '9b2c6f0e-4d1a-4e8b-8f3c-2a7d5e6b1c90';

function setup() {
    const repository = { findByUserId: vi.fn(), save: vi.fn().mockResolvedValue({ userId }) };
    const service = new ProfileService(repository as unknown as ProfileRepository);

    return { service, repository };
}

describe('ProfileService.save', () => {
    it('saves the profile of the signed-in account, storing an empty biography as null', async () => {
        const { service, repository } = setup();

        await service.save(userId, { expectedUserId: userId, avatarPresetId: 'fox', bio: '   ' });

        expect(repository.save).toHaveBeenCalledExactlyOnceWith(userId, { avatarPresetId: 'fox', bio: null });
    });

    it('rejects a save meant for another account without writing', () => {
        const { service, repository } = setup();

        let error: unknown;
        try {
            void service.save(userId, { expectedUserId: otherUserId, avatarPresetId: 'fox', bio: null });
        } catch (caught) {
            error = caught;
        }

        expect(error).toMatchObject({ status: 401, response: AUTH_ERRORS.authenticationRequired });
        expect(repository.save).not.toHaveBeenCalled();
    });
});
