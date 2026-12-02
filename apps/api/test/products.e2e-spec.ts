import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';

// Vraies requêtes HTTP sur toute l'app ; seule la base est remplacée par un faux.
describe('GET /products/by-id/:id (e2e)', () => {
  let app: INestApplication<App>;
  const prisma = { product: { findFirst: vi.fn() } };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      // Pas de configuration Resend en test (ni en CI) : faux service d'email
      .overrideProvider(MailService)
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  it('200 : renvoie le produit visible', async () => {
    const product = { id: 11, name: 'Fer plat', slug: 'fer-plat' };
    prisma.product.findFirst.mockResolvedValue(product);

    const res = await get('/products/by-id/11').expect(200);

    expect(res.body).toEqual(product);
  });

  it('404 : produit inexistant ou caché', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await get('/products/by-id/999').expect(404);
  });

  it('400 : id qui n’est pas un entier (ParseIntPipe)', async () => {
    await get('/products/by-id/abc').expect(400);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
  });

  it('404 (et pas 500) : id trop grand pour un Int PostgreSQL', async () => {
    await get('/products/by-id/3000000000').expect(404);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
  });

  it("n'empiète pas sur /products/:slug", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat', slug: 'fer-plat' });

    await get('/products/fer-plat').expect(200);
    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: 'fer-plat', isVisible: true } }),
    );
  });
});
