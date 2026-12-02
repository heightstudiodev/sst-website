import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';

// Le VRAI ThrottlerGuard (pas de overrideGuard ici). Jeton : voir vitest.config.e2e.ts
const TOKEN = 'test-internal-token';

describe('POST /quote-requests — rate limiting (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  const mail = { send: vi.fn(), sstAddress: 'sst@example.com' };

  const valid = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Bonjour',
    gdprConsent: true,
  };

  // Une app neuve par test : les compteurs (en mémoire) repartent de zéro
  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.quoteRequest.create.mockResolvedValue({ id: 1, status: 'NEW', createdAt: new Date() });
    mail.send.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  // Une demande « envoyée par le serveur Next » pour le visiteur clientIp
  const postAs = (clientIp: string, token = TOKEN) =>
    request(app.getHttpServer())
      .post('/quote-requests')
      .set('X-Internal-Token', token)
      .set('X-Client-IP', clientIp)
      .send(valid);

  it('accepte 5 demandes puis répond 429 à la 6e, avec Retry-After', async () => {
    for (let i = 0; i < 5; i++) {
      await postAs('203.0.113.1').expect(201);
    }

    const res = await postAs('203.0.113.1').expect(429);

    // Retry-After : secondes avant de pouvoir réessayer (au plus 10 minutes)
    const retryAfter = Number(res.headers['retry-after']);
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(600);
    expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(5); // la 6e n'est pas enregistrée
  });

  it('compte chaque visiteur séparément (IP transmise avec le bon jeton)', async () => {
    for (let i = 0; i < 5; i++) {
      await postAs('203.0.113.1').expect(201);
    }
    await postAs('203.0.113.1').expect(429);

    // Un autre visiteur, derrière le même serveur Next, n'est pas bloqué
    await postAs('203.0.113.2').expect(201);
  });

  it('ignore une IP inventée sans le bon jeton (on ne contourne pas la limite)', async () => {
    // Un script appelle l'API directement et change d'IP à chaque requête
    for (let i = 0; i < 5; i++) {
      await postAs(`198.51.100.${i}`, 'mauvais-jeton').expect(201);
    }
    // Les 5 ont été comptées sur l'IP réelle de la connexion : la 6e est bloquée
    await postAs('198.51.100.99', 'mauvais-jeton').expect(429);
  });

  it('ne limite pas les autres routes (catalogue)', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat', slug: 'fer-plat' });
    for (let i = 0; i < 7; i++) {
      await request(app.getHttpServer()).get('/products/by-id/11').expect(200);
    }
  });
});
