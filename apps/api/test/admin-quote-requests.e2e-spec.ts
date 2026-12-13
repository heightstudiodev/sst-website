import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';

// Le VRAI JwtAuthGuard et un VRAI jeton. Clé de test : voir vitest.config.e2e.ts
describe('/admin/quote-requests (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;
  const prisma = {
    quoteRequest: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.quoteRequest.findMany.mockResolvedValue([]);
    prisma.quoteRequest.count.mockResolvedValue(0);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(MailService)
      .useValue({ send: vi.fn(), sstAddress: 'sst@example.com' })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    // Un vrai jeton, signé avec la clé de test de l'application
    token = await moduleRef.get(JwtService, { strict: false }).signAsync({
      sub: 1,
      email: 'admin@sst.ma',
    });
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const auth = { Authorization: '' };
  beforeEach(() => {
    auth.Authorization = `Bearer ${token}`;
  });

  describe('sans être connecté : tout est refusé (401)', () => {
    it('GET /admin/quote-requests', async () => {
      await http().get('/admin/quote-requests').expect(401);
    });
    it('GET /admin/quote-requests/1', async () => {
      await http().get('/admin/quote-requests/1').expect(401);
    });
    it('PATCH /admin/quote-requests/1/status', async () => {
      await http().patch('/admin/quote-requests/1/status').send({ status: 'DONE' }).expect(401);
    });
    it('avec un faux jeton', async () => {
      await http()
        .get('/admin/quote-requests')
        .set('Authorization', 'Bearer nimportequoi')
        .expect(401);
    });
    it('et la base n’est jamais interrogée', async () => {
      await http().get('/admin/quote-requests').expect(401);
      expect(prisma.quoteRequest.findMany).not.toHaveBeenCalled();
    });
  });

  describe('GET /admin/quote-requests', () => {
    it('renvoie la liste paginée', async () => {
      const res = await http().get('/admin/quote-requests').set(auth).expect(200);
      expect(res.body).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    });

    it('filtre par statut', async () => {
      await http().get('/admin/quote-requests?status=NEW').set(auth).expect(200);
      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'NEW' } }),
      );
    });

    it.each(['?status=HACKED', '?limit=1000', '?limit=0', '?page=0', '?page=abc'])(
      'refuse un paramètre invalide (400) : %s',
      async (query) => {
        await http().get(`/admin/quote-requests${query}`).set(auth).expect(400);
      },
    );
  });

  describe('GET /admin/quote-requests/:id', () => {
    it('renvoie le détail', async () => {
      prisma.quoteRequest.findUnique.mockResolvedValue({ id: 3, name: 'Jean' });
      const res = await http().get('/admin/quote-requests/3').set(auth).expect(200);
      expect(res.body).toEqual({ id: 3, name: 'Jean' });
    });

    it('404 si la demande n’existe pas', async () => {
      prisma.quoteRequest.findUnique.mockResolvedValue(null);
      await http().get('/admin/quote-requests/999').set(auth).expect(404);
    });

    it('400 si l’id n’est pas un nombre', async () => {
      await http().get('/admin/quote-requests/abc').set(auth).expect(400);
    });
  });

  describe('PATCH /admin/quote-requests/:id/status', () => {
    it('change le statut', async () => {
      prisma.quoteRequest.update.mockResolvedValue({ id: 3, status: 'DONE' });
      const res = await http()
        .patch('/admin/quote-requests/3/status')
        .set(auth)
        .send({ status: 'DONE' })
        .expect(200);
      expect(res.body).toEqual({ id: 3, status: 'DONE' });
    });

    it('refuse un statut inconnu (400)', async () => {
      await http().patch('/admin/quote-requests/3/status').set(auth).send({ status: 'HACKED' }).expect(400);
      expect(prisma.quoteRequest.update).not.toHaveBeenCalled();
    });

    it('refuse de modifier un autre champ (400) : seul le statut est modifiable', async () => {
      await http()
        .patch('/admin/quote-requests/3/status')
        .set(auth)
        .send({ status: 'DONE', email: 'pirate@example.com' })
        .expect(400);
      expect(prisma.quoteRequest.update).not.toHaveBeenCalled();
    });
  });
});
