import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';

// Le VRAI ThrottlerGuard. Jeton : voir vitest.config.e2e.ts
const TOKEN = 'test-internal-token';

describe('POST /auth/login — rate limiting (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = {
    adminUser: { findUnique: vi.fn() },
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  const mail = { send: vi.fn(), sstAddress: 'sst@example.com' };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.adminUser.findUnique.mockResolvedValue(null); // email inconnu → 401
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

  const loginAs = (clientIp: string) =>
    request(app.getHttpServer())
      .post('/auth/login')
      .set('X-Internal-Token', TOKEN)
      .set('X-Client-IP', clientIp)
      .send({ email: 'pirate@example.com', password: 'mauvais' });

  it('refuse 5 essais (401) puis bloque le 6e (429) pour 15 minutes', async () => {
    for (let i = 0; i < 5; i++) {
      await loginAs('203.0.113.1').expect(401);
    }
    const res = await loginAs('203.0.113.1').expect(429);

    // La règle de la connexion (15 min), pas celle des devis (10 min)
    const retryAfter = Number(res.headers['retry-after']);
    expect(retryAfter).toBeGreaterThan(600);
    expect(retryAfter).toBeLessThanOrEqual(900);
  });

  it('ne bloque pas les demandes de devis du même visiteur', async () => {
    for (let i = 0; i < 6; i++) {
      await loginAs('203.0.113.1');
    }
    await request(app.getHttpServer())
      .post('/quote-requests')
      .set('X-Internal-Token', TOKEN)
      .set('X-Client-IP', '203.0.113.1')
      .send({
        name: 'Jean Dupont',
        phone: '06 12 34 56 78',
        email: 'jean@example.com',
        message: 'Merci de chiffrer 10 poutrelles',
        gdprConsent: true,
      })
      .expect(201);
  });
});
