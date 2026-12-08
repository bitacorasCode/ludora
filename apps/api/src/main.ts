import { EVENT_STREAM_PATH } from '@ludora/contracts/events';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Request } from 'express';

import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { createRequestObservabilityMiddleware } from './common/observability/request-observability.js';
import { InternalRequestService } from './common/services/index.js';
import { getWebOrigin } from './config/web-origin.js';

const DEFAULT_API_PORT = 3001;

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    app.enableShutdownHooks();

    app.use(createRequestObservabilityMiddleware(app.get(InternalRequestService)));

    // Every other route is called only by the Next server, so browsers get no CORS access to them.
    const webOrigin = getWebOrigin();
    app.enableCors((request: Request, callback: (error: Error | null, options: { origin: string | false; methods: string[] }) => void) => {
        callback(null, { origin: request.url.startsWith(EVENT_STREAM_PATH) ? webOrigin : false, methods: ['GET'] });
    });

    app.useGlobalPipes(new StandardSchemaValidationPipe());

    app.useGlobalFilters(new PrismaExceptionFilter(app.getHttpAdapter()));

    await app.listen(process.env.PORT ?? DEFAULT_API_PORT);
}

await bootstrap();
