import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { resetDatabase } from './database.js';

/** Boots the whole API, background listeners included, against the integration database. */
export async function startIntegrationApp() {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = module.createNestApplication({ logger: false });
    await app.init();

    return app;
}

export async function stopIntegrationApp(app: INestApplication | undefined) {
    if (!app) return;

    await resetDatabase(app.get(PrismaService));
    await app.close();
}
