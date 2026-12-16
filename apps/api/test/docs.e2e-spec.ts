import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';
import { setupDocs } from './../src/setup-docs.js';

describe('Swagger /docs (e2e)', () => {
  let app: INestApplication<App>;

  async function start(nodeEnv: string, enableDocs: string | undefined) {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(MailService)
      .useValue({})
      .compile();

    // Après compile() : le .env local est déjà chargé, il ne peut pas fausser le test
    vi.stubEnv('NODE_ENV', nodeEnv);
    vi.stubEnv('ENABLE_DOCS', enableDocs);
    app = moduleRef.createNestApplication();
    setupApp(app);
    setupDocs(app);
    await app.init();
  }

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it.each([
    ['test', undefined],
    ['development', undefined],
    ['production', 'true'],
  ])('ouvert avec NODE_ENV=%s et ENABLE_DOCS=%s', async (nodeEnv, enableDocs) => {
    await start(nodeEnv, enableDocs);

    await request(app.getHttpServer()).get('/docs').expect(200);
    const res = await request(app.getHttpServer()).get('/docs-json').expect(200);
    expect(res.body.info.title).toBe('API SST');
  });

  it.each([undefined, 'false', '1'])(
    'fermé en production avec ENABLE_DOCS=%s',
    async (enableDocs) => {
      await start('production', enableDocs);

      // Le schéma JSON et YAML compte autant que la page
      for (const path of ['/docs', '/docs-json', '/docs-yaml']) {
        await request(app.getHttpServer()).get(path).expect(404);
      }
      // Le reste de l'API répond toujours
      await request(app.getHttpServer()).get('/').expect(200);
    },
  );
});
