import { INTERNAL_REQUEST_HEADERS } from '@ludora/security';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';
import type { Request } from 'express';

import { INTERNAL_REQUEST_ERRORS } from '../constants/index.js';
import { AllowDirectAccess } from '../decorators/index.js';
import { InternalRequestService } from '../services/internal-request.service.js';
import { InternalRequestGuard } from './internal-request.guard.js';

const INTERNAL_SECRET = 'b'.repeat(64);

class Routes {
    signedOnly() { /* reachable only from the Next server */ }

    @AllowDirectAccess()
    health() { /* platform health check */ }
}

@AllowDirectAccess()
class PublicRoutes {
    anything() { /* every handler inherits the class exemption */ }
}

describe('InternalRequestGuard', () => {
    const guard = new InternalRequestGuard(
        new InternalRequestService(new ConfigService({ INTERNAL_API_SECRET: INTERNAL_SECRET })),
        new Reflector(),
    );

    function createContext(headers: Record<string, string>, controller: object, handler: () => void) {
        const request = { headers } as unknown as Request;

        return new ExecutionContextHost([request, {}], controller as never, handler);
    }

    it('allows requests signed with the internal secret', () => {
        const context = createContext(
            { [INTERNAL_REQUEST_HEADERS.secret]: INTERNAL_SECRET },
            Routes,
            Routes.prototype.signedOnly,
        );

        expect(guard.canActivate(context)).toBe(true);
    });

    it.each([
        ['without the secret', {}],
        ['with a wrong secret', { [INTERNAL_REQUEST_HEADERS.secret]: 'c'.repeat(64) }],
        ['with a truncated secret', { [INTERNAL_REQUEST_HEADERS.secret]: INTERNAL_SECRET.slice(1) }],
    ])('rejects direct calls %s with 403 and the stable error code', (_case, headers) => {
        const context = createContext(headers, Routes, Routes.prototype.signedOnly);

        expect(() => guard.canActivate(context)).toThrow(
            expect.objectContaining({
                status: 403,
                response: expect.objectContaining({
                    errorCode: INTERNAL_REQUEST_ERRORS.untrustedRequest.errorCode,
                }),
            }),
        );
    });

    it('lets routes marked with AllowDirectAccess through without the secret', () => {
        expect(guard.canActivate(createContext({}, Routes, Routes.prototype.health))).toBe(true);
        expect(guard.canActivate(createContext({}, PublicRoutes, PublicRoutes.prototype.anything))).toBe(true);
    });
});
