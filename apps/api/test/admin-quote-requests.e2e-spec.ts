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
    it('GET /admin/quote-requests/export', async () => {
      await http().get('/admin/quote-requests/export').expect(401);
      await http()
        .get('/admin/quote-requests/export')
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

  describe('GET /admin/quote-requests/export', () => {
    it('n’est PAS lue comme un id (route déclarée avant /:id)', async () => {
      // Si /:id passait en premier, ParseIntPipe répondrait 400 sur « export »
      await http().get('/admin/quote-requests/export').set(auth).expect(200);
      expect(prisma.quoteRequest.findUnique).not.toHaveBeenCalled();
    });

    it('renvoie un CSV avec le BOM et les bons en-têtes', async () => {
      const res = await http()
        .get('/admin/quote-requests/export')
        .set(auth)
        .buffer(true)
        .parse((response, callback) => {
          const chunks: Buffer[] = [];
          response.on('data', (chunk: Buffer) => chunks.push(chunk));
          response.on('end', () => callback(null, Buffer.concat(chunks)));
        })
        .expect(200);

      const body = (res.body as Buffer).toString('utf-8');
      expect(body.startsWith('\uFEFF"Numéro";"Date"')).toBe(true);
      expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
      expect(res.headers['content-disposition']).toMatch(
        /^attachment; filename="demandes-devis-\d{4}-\d{2}-\d{2}\.csv"$/,
      );
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('applique le filtre de statut', async () => {
      await http().get('/admin/quote-requests/export?status=NEW').set(auth).expect(200);
      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'NEW' } }),
      );
    });

    it.each(['?status=HACKED', '?page=2'])('refuse un paramètre invalide (400) : %s', async (q) => {
      await http().get(`/admin/quote-requests/export${q}`).set(auth).expect(400);
    });

    // SST-50 : une demande piégée par un visiteur, exportée de bout en bout
    it('neutralise les formules et échappe guillemets et sauts de ligne (revue SST-50)', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([
        {
          id: 1,
          createdAt: new Date('2026-01-15T10:00:00Z'),
          status: 'NEW',
          name: '=HYPERLINK("http://pirate.example","Cliquez")',
          company: '@SUM(A1:A9)',
          email: '=cmd@pirate.example',
          phone: '+33 6 12 34 56 78',
          product: null,
          message: 'Bonjour ; "devis"\n=1+1',
          gdprConsent: true,
        },
      ]);

      const res = await http()
        .get('/admin/quote-requests/export')
        .set(auth)
        .buffer(true)
        .parse((response, callback) => {
          const chunks: Buffer[] = [];
          response.on('data', (chunk: Buffer) => chunks.push(chunk));
          response.on('end', () => callback(null, Buffer.concat(chunks)));
        })
        .expect(200);

      const row = (res.body as Buffer).toString('utf-8').split('\r\n')[1];
      expect(row).toBe(
        [
          '"1"',
          '"2026-01-15 11:00"',
          '"Nouveau"',
          `"'=HYPERLINK(""http://pirate.example"",""Cliquez"")"`,
          `"'@SUM(A1:A9)"`,
          `"'=cmd@pirate.example"`,
          '"+33 6 12 34 56 78"',
          '""',
          '"Bonjour ; ""devis""\n=1+1"',
          '"Oui"',
        ].join(';'),
      );
      // Seulement les colonnes utiles : ni productId, ni updatedAt, ni autre champ interne
      const { select } = prisma.quoteRequest.findMany.mock.calls[0][0];
      expect(Object.keys(select).sort()).toEqual(
        ['company', 'createdAt', 'email', 'gdprConsent', 'id', 'message', 'name', 'phone', 'product', 'status'],
      );
    });
  });
});
