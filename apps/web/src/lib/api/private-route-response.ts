import 'server-only';

import { NextResponse } from 'next/server';

import { type ActionError, type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { API_ERROR_CODES, HTTP_STATUS } from './constants';

const MAX_HTTP_ERROR_STATUS = 599;

const ERROR_HTTP_STATUS: Partial<Record<string, number>> = {
    [API_ERROR_CODES.authenticationRequired]: HTTP_STATUS.unauthorized,
    [API_ERROR_CODES.unavailable]: HTTP_STATUS.serviceUnavailable,
};

function getErrorStatus({ errorCode, statusCode }: ActionError): number {
    if (
        statusCode
        && statusCode >= HTTP_STATUS.badRequest
        && statusCode <= MAX_HTTP_ERROR_STATUS
    ) {
        return statusCode;
    }

    return ERROR_HTTP_STATUS[errorCode] ?? HTTP_STATUS.badGateway;
}

export function privateRouteResponse<TData>(result: ActionResult<TData>) {
    return NextResponse.json(result, {
        status: result.status === OPERATION_STATUS.success
            ? HTTP_STATUS.ok
            : getErrorStatus(result.error),
        headers: { 'Cache-Control': 'private, no-store' },
    });
}
