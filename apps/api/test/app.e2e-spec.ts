import { randomUUID } from 'node:crypto';

import { EVENT_STREAM_PATH } from '@ludora/contracts/events';
import { HTTP_REQUEST_ID_HEADER, isHttpRequestId } from '@ludora/contracts/http';
import { INTERNAL_REQUEST_HEADERS } from '@ludora/security';
import { INestApplication, RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { ConfigService } from '@nestjs/config';
import { DiscoveryModule, DiscoveryService } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from '../src/app.module.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { INTERNAL_REQUEST_ERRORS } from '../src/common/constants/index.js';
import { ALLOW_DIRECT_ACCESS_KEY } from '../src/common/decorators/index.js';
import { createRequestObservabilityMiddleware } from '../src/common/observability/request-observability.js';
import { InternalRequestService } from '../src/common/services/index.js';


type RouteDefinition = {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  path: string;
  allowsDirectAccess: boolean;
  requiresJwt: boolean;
};

const HEALTH_ROUTE = 'get /health';
const EVENT_STREAM_ROUTE = `get ${EVENT_STREAM_PATH}`;

function readMetadata<T>(key: string, target: object): T | undefined {
  return Reflect.getMetadata(key, target) as T | undefined;
}

/** Every controller route registered in the application, read from Nest metadata. */
function listRoutes(app: INestApplication): RouteDefinition[] {
  return app.get(DiscoveryService).getControllers().flatMap(({ metatype }) => {
    if (!metatype) return [];

    const controllerPath = readMetadata<string>(PATH_METADATA, metatype) ?? '';
    const controllerGuards = readMetadata<unknown[]>(GUARDS_METADATA, metatype) ?? [];
    const controllerAllowsDirectAccess = readMetadata<boolean>(ALLOW_DIRECT_ACCESS_KEY, metatype) === true;
    const prototype = metatype.prototype as Record<string, unknown>;

    return Object.getOwnPropertyNames(prototype).flatMap((name) => {
      const handler = prototype[name];
      if (name === 'constructor' || typeof handler !== 'function') return [];

      const handlerPath = readMetadata<string>(PATH_METADATA, handler);
      const requestMethod = readMetadata<RequestMethod>(METHOD_METADATA, handler);
      if (handlerPath === undefined || requestMethod === undefined) return [];

      const guards = [...controllerGuards, ...(readMetadata<unknown[]>(GUARDS_METADATA, handler) ?? [])];
      const path = `/${controllerPath}/${handlerPath}`.replace(/\/+/g, '/').replace(/(.)\/$/, '$1');

      return [{
        method: RequestMethod[requestMethod].toLowerCase() as RouteDefinition['method'],
        path,
        allowsDirectAccess: controllerAllowsDirectAccess
          || readMetadata<boolean>(ALLOW_DIRECT_ACCESS_KEY, handler) === true,
        requiresJwt: guards.includes(JwtAuthGuard),
      }];
    });
  });
}

function withSampleParams(path: string) {
  return path.replace(/:[^/]+/g, () => randomUUID());
}

function createClientIp() {
  return `2001:db8::${randomUUID().slice(0, 4)}`;
}

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule, DiscoveryModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(createRequestObservabilityMiddleware(app.get(InternalRequestService)));
    await app.init();
  });

  it('returns 404 for GET / and replaces an untrusted request ID', async () => {
    const requestId = randomUUID();
    const response = await request(app.getHttpServer())
      .get('/')
      .set(HTTP_REQUEST_ID_HEADER, requestId)
      .expect(404);

    expect(isHttpRequestId(response.headers[HTTP_REQUEST_ID_HEADER])).toBe(true);
    expect(response.headers[HTTP_REQUEST_ID_HEADER]).not.toBe(requestId);
  });

  it('/health (GET) checks connectivity without returning user data', () => {
    const requestId = randomUUID();
    const internalSecret = app.get(ConfigService).getOrThrow<string>('INTERNAL_API_SECRET');

    return request(app.getHttpServer())
      .get('/health')
      .set(HTTP_REQUEST_ID_HEADER, requestId)
      .set(INTERNAL_REQUEST_HEADERS.secret, internalSecret)
      .expect(200)
      .expect(HTTP_REQUEST_ID_HEADER, requestId)
      .expect({ status: 'ok', database: 'connected' });
  });

  it('exposes only the health check and the event stream to callers without the internal secret', async () => {
    const routes = listRoutes(app);
    const directRoutes = routes
      .filter(({ allowsDirectAccess }) => allowsDirectAccess)
      .map(({ method, path }) => `${method} ${path}`);

    expect(routes.length).toBeGreaterThan(10);
    expect(directRoutes.toSorted()).toEqual([EVENT_STREAM_ROUTE, HEALTH_ROUTE].toSorted());

    for (const { method, path } of routes.filter(({ allowsDirectAccess }) => !allowsDirectAccess)) {
      const response = await request(app.getHttpServer())[method](withSampleParams(path));

      expect({ route: `${method} ${path}`, status: response.status, errorCode: response.body.errorCode }).toEqual({
        route: `${method} ${path}`,
        status: 403,
        errorCode: INTERNAL_REQUEST_ERRORS.untrustedRequest.errorCode,
      });
    }
  });

  it('refuses the event stream without a valid ticket', async () => {
    await request(app.getHttpServer()).get(EVENT_STREAM_PATH).expect(401);
    await request(app.getHttpServer()).get(`${EVENT_STREAM_PATH}?ticket=invalid`).expect(401);
  });

  it('requires a session on every route guarded by JwtAuthGuard', async () => {
    const internalSecret = app.get(ConfigService).getOrThrow<string>('INTERNAL_API_SECRET');
    const jwtRoutes = listRoutes(app).filter(({ requiresJwt }) => requiresJwt);

    expect(jwtRoutes.map(({ path }) => path)).toContain('/auth/me');

    for (const { method, path } of jwtRoutes) {
      const response = await request(app.getHttpServer())[method](withSampleParams(path))
        .set(INTERNAL_REQUEST_HEADERS.secret, internalSecret)
        .set(INTERNAL_REQUEST_HEADERS.clientIp, createClientIp());

      expect({ route: `${method} ${path}`, status: response.status }).toEqual({
        route: `${method} ${path}`,
        status: 401,
      });
    }
  });

  afterEach(async () => {
    await app.close();
  });
});
