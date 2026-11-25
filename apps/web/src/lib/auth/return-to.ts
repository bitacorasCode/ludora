import { z } from 'zod';

import {
    type AccountSection,
    APP_ROUTES,
    AUTH_RETURN_TO_PARAM,
    findAccountSection,
    getRoomInvitationPath,
} from '@/config/routes';

export { AUTH_RETURN_TO_PARAM };

const roomInvitationPrefix = `${APP_ROUTES.roomInvite}/`;
const roomInviteCodeSchema = z.uuidv4();

export type AuthReturnTo = AccountSection['href'] | ReturnType<typeof getRoomInvitationPath>;

export function getAuthReturnTo(value: unknown): AuthReturnTo | undefined {
    const section = findAccountSection(value);

    if (section) return section.href;
    if (typeof value !== 'string' || !value.startsWith(roomInvitationPrefix)) return undefined;

    const code = roomInviteCodeSchema.safeParse(value.slice(roomInvitationPrefix.length));

    return code.success ? getRoomInvitationPath(code.data) : undefined;
}

export function getAuthLocation(
    pathname: typeof APP_ROUTES.login | typeof APP_ROUTES.register,
    returnTo?: AuthReturnTo,
) {
    return {
        pathname,
        query: returnTo ? { [AUTH_RETURN_TO_PARAM]: returnTo } : {},
    };
}
