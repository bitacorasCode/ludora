import { EventEmitter } from 'node:events';

import { HTTP_REQUEST_ID_HEADER } from '@ludora/contracts/http';
import { HttpStatus } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { vi } from 'vitest';

import type { InternalRequestService } from '../services/internal-request.service.js';
import {
    API_OBSERVABILITY_EVENT,
    createRequestObservabilityMiddleware,
    measureDependency,
    recordDatabaseQuery,
} from './request-observability.js';

const TRUSTED_REQUEST_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

type FakeResponse = EventEmitter & {
    statusCode: number;
    headersSent: boolean;
    writableFinished: boolean;
    setHeader: ReturnType<typeof vi.fn>;
};

function createExchange({ isTrusted = true, routePath }: { isTrusted?: boolean; routePath?: string } = {}) {
    const request = {
        method: 'GET',
        headers: { [HTTP_REQUEST_ID_HEADER]: TRUSTED_REQUEST_ID },
        route: routePath ? { path: routePath } : undefined,
    } as unknown as Request;
    const response = Object.assign(new EventEmitter(), {
        statusCode: HttpStatus.OK,
        headersSent: false,
        writableFinished: false,
        setHeader: vi.fn(),
    }) as FakeResponse;
    const internalRequests = { isTrusted: () => isTrusted } as unknown as InternalRequestService;

    return { request, response, middleware: createRequestObservabilityMiddleware(internalRequests) };
}

function loggedEvents() {
    return vi.mocked(console.info).mock.calls.map(([line]) => JSON.parse(String(line)) as Record<string, unknown>);
}

describe('request observability', () => {
    beforeEach(() => {
        vi.spyOn(console, 'info').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('keeps a trusted request ID and replaces one from an untrusted caller', () => {
        const trusted = createExchange();
        const untrusted = createExchange({ isTrusted: false });

        trusted.middleware(trusted.request, trusted.response as unknown as Response, vi.fn());
        untrusted.middleware(untrusted.request, untrusted.response as unknown as Response, vi.fn());

        expect(trusted.response.setHeader).toHaveBeenCalledExactlyOnceWith(HTTP_REQUEST_ID_HEADER, TRUSTED_REQUEST_ID);
        expect(untrusted.response.setHeader).toHaveBeenCalledExactlyOnceWith(HTTP_REQUEST_ID_HEADER, expect.any(String));
        expect(untrusted.response.setHeader.mock.calls[0][1]).not.toBe(TRUSTED_REQUEST_ID);
    });

    it('logs the route, status, duration, and database time of a completed request, including rate limits', () => {
        vi.spyOn(performance, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(1250.4);
        const { request, response, middleware } = createExchange({ routePath: '/rooms/:roomId' });
        const next: NextFunction = () => {
            recordDatabaseQuery(12.3);
            recordDatabaseQuery(7.6);
        };

        middleware(request, response as unknown as Response, next);
        Object.assign(response, { statusCode: HttpStatus.TOO_MANY_REQUESTS, headersSent: true, writableFinished: true });
        response.emit('close');

        expect(loggedEvents()).toEqual([{
            service: 'api',
            event: API_OBSERVABILITY_EVENT.request,
            requestId: TRUSTED_REQUEST_ID,
            method: 'GET',
            route: '/rooms/:roomId',
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            outcome: 'completed',
            durationMs: 250,
            databaseQueryCount: 2,
            databaseDurationMs: 20,
        }]);
    });

    it('marks a request that closed before responding as aborted, without a status or route', () => {
        const { request, response, middleware } = createExchange();

        middleware(request, response as unknown as Response, vi.fn());
        response.emit('close');

        expect(loggedEvents()[0]).toMatchObject({ route: 'unmatched', outcome: 'aborted' });
        expect(loggedEvents()[0]).not.toHaveProperty('statusCode');
    });

    it('logs the outcome and duration of a dependency call and keeps its result or error', async () => {
        vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(40).mockReturnValueOnce(100).mockReturnValueOnce(130);
        const failure = new Error('provider down');

        await expect(measureDependency('resend', 'send', async () => 'sent')).resolves.toBe('sent');
        await expect(measureDependency('resend', 'send', () => Promise.reject(failure))).rejects.toBe(failure);

        expect(loggedEvents()).toEqual([
            { service: 'api', event: API_OBSERVABILITY_EVENT.dependency, dependency: 'resend', operation: 'send', outcome: 'success', durationMs: 40 },
            { service: 'api', event: API_OBSERVABILITY_EVENT.dependency, dependency: 'resend', operation: 'send', outcome: 'error', durationMs: 30 },
        ]);
    });
});
