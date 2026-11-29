import {
    type CanActivate,
    type ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { INTERNAL_REQUEST_ERRORS } from '../constants/index.js';
import { ALLOW_DIRECT_ACCESS_KEY } from '../decorators/index.js';
import { InternalRequestService } from '../services/index.js';

/**
 * Registered globally: only the Next server, which signs every request with the
 * internal secret, may call the API unless a route opts out with AllowDirectAccess.
 */
@Injectable()
export class InternalRequestGuard implements CanActivate {
    constructor(
        private readonly internalRequestService: InternalRequestService,
        private readonly reflector: Reflector,
    ) { }

    canActivate(context: ExecutionContext): boolean {
        const allowsDirectAccess = this.reflector.getAllAndOverride<boolean>(
            ALLOW_DIRECT_ACCESS_KEY,
            [context.getHandler(), context.getClass()],
        );

        if (allowsDirectAccess) {
            return true;
        }

        const request = context.switchToHttp().getRequest<Request>();

        if (!this.internalRequestService.isTrusted(request)) {
            const { message, errorCode } =
                INTERNAL_REQUEST_ERRORS.untrustedRequest;

            throw new ForbiddenException(message, { errorCode });
        }

        return true;
    }
}
