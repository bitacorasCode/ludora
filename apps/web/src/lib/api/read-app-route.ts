import { z } from 'zod';

import { type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { API_ERROR_CODES, API_METHOD, API_REQUEST_DEFAULTS, JSON_MEDIA_TYPE } from './constants';

export function createAppRouteResultSchema<TData>(data: z.ZodType<TData>): z.ZodType<ActionResult<TData>> {
    return z.discriminatedUnion('status', [
        z.object({ status: z.literal(OPERATION_STATUS.success), data }),
        z.object({
            status: z.literal(OPERATION_STATUS.error),
            error: z.object({
                errorCode: z.string().min(1),
                statusCode: z.number().int().optional(),
                retryAfterSeconds: z.number().int().positive().optional(),
            }),
        }),
    ]);
}

export function readAppRoute<TData>(
    path: string,
    schema: z.ZodType<ActionResult<TData>>,
    signal?: AbortSignal,
): Promise<ActionResult<TData>> {
    return requestAppRoute(path, schema, { signal });
}

export function postAppRoute<TData>(
    path: string,
    schema: z.ZodType<ActionResult<TData>>,
    body: object,
    signal: AbortSignal,
): Promise<ActionResult<TData>> {
    return requestAppRoute(path, schema, {
        method: API_METHOD.post,
        headers: { 'Content-Type': JSON_MEDIA_TYPE },
        body: JSON.stringify(body),
        signal,
    });
}

async function requestAppRoute<TData>(
    path: string,
    schema: z.ZodType<ActionResult<TData>>,
    options: RequestInit,
): Promise<ActionResult<TData>> {
    let response: Response;

    try {
        response = await fetch(path, {
            cache: API_REQUEST_DEFAULTS.cache,
            credentials: 'same-origin',
            ...options,
        });
    } catch {
        return {
            status: OPERATION_STATUS.error,
            error: { errorCode: API_ERROR_CODES.unavailable },
        };
    }

    const validation = schema.safeParse(await response.json().catch(() => null));

    if (!validation.success || (!response.ok && validation.data.status === OPERATION_STATUS.success)) {
        return {
            status: OPERATION_STATUS.error,
            error: { errorCode: API_ERROR_CODES.invalidResponse, statusCode: response.status },
        };
    }

    const result = validation.data;

    if (result.status === OPERATION_STATUS.success) return result;

    return {
        status: OPERATION_STATUS.error,
        error: { ...result.error, statusCode: response.status },
    };
}
