import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { Prisma } from './../src/generated/prisma/client.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';
import { ThrottlerGuard } from '@nestjs/throttler';

// On envoie de vraies requêtes HTTP à toute l'app (ValidationPipe, contrôleur,
// service, exceptions). Seule la base est remplacée par un faux Prisma :
// le test tourne sans PostgreSQL et ne crée rien dans la base de dev.
describe('POST /quote-requests (e2e)', () => {
  let app: INestApplication<App>;

  const mail = { send: vi.fn(), sstAddress: 'sst@example.com' };

  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };

  const valid = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Je souhaite un devis pour 10 poutrelles IPE 200.',
    gdprConsent: true,
  };

  const created = {
    id: 1,
    status: 'NEW',
    createdAt: new Date('2026-12-02T10:00:00.000Z'),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      // Faux service d'email : aucun envoi réel, et pas besoin de clé Resend
      .overrideProvider(MailService)
      .useValue(mail)
      // Ces tests envoient plus de 5 demandes : le rate limiting est testé à part
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    setupApp(app); // la même configuration que main.ts
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.quoteRequest.create.mockResolvedValue(created);
    mail.send.mockResolvedValue(undefined);
  });

  const post = (body: object) =>
    request(app.getHttpServer()).post('/quote-requests').send(body);

  it('201 : crée une demande générale', async () => {
    const res = await post(valid).expect(201);

    // Le JSON transforme la date en chaîne
    expect(res.body).toEqual({ ...created, createdAt: created.createdAt.toISOString() });
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
    expect(prisma.quoteRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining(valid) }),
    );
  });

  it('201 : crée une demande liée à un produit visible', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11 });

    await post({ ...valid, productId: 11 }).expect(201);

    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 11, isVisible: true } }),
    );
  });

  it('400 : produit inexistant ou caché', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    const res = await post({ ...valid, productId: 999 }).expect(400);

    expect(res.body.message).toBe('Produit concerné introuvable');
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  it('400 : téléphone invalide, avec le message en français', async () => {
    const res = await post({ ...valid, phone: '----------' }).expect(400);

    expect(res.body.message).toContain('Numéro de téléphone invalide');
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  it('400 : consentement RGPD refusé', async () => {
    const res = await post({ ...valid, gdprConsent: false }).expect(400);

    expect(res.body.message).toContain('Le consentement RGPD est obligatoire');
  });

  it('400 : plusieurs erreurs renvoyées en une fois', async () => {
    const res = await post({ ...valid, email: 'pas-un-email', gdprConsent: false }).expect(400);

    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'Adresse email invalide',
        'Le consentement RGPD est obligatoire',
      ]),
    );
  });

  it('400 : un visiteur ne peut pas choisir le statut (forbidNonWhitelisted)', async () => {
    const res = await post({ ...valid, status: 'DONE' }).expect(400);

    expect(res.body.message).toContain('property status should not exist');
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  it('201 : honeypot rempli, réponse normale mais rien en base ni email', async () => {
    const res = await post({ ...valid, website: 'https://spam.example' }).expect(201);

    expect(res.body).toMatchObject({ status: 'NEW' });
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('400 : corps vide', async () => {
    await post({}).expect(400);
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  // Correctifs de la revue de la PR #13
  it('400 (et pas 500) : productId null', async () => {
    await post({ ...valid, productId: null }).expect(400);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
  });

  it('400 (et pas 500) : productId trop grand pour un Int PostgreSQL', async () => {
    await post({ ...valid, productId: 3_000_000_000 }).expect(400);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
  });

  it("400 : nom et message faits seulement d'espaces", async () => {
    await post({ ...valid, name: '   ', message: '   ' }).expect(400);
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  it('enregistre les champs texte sans les espaces autour', async () => {
    await post({ ...valid, name: '  Jean Dupont  ', company: '   ' }).expect(201);

    const { data } = prisma.quoteRequest.create.mock.calls[0][0];
    expect(data.name).toBe('Jean Dupont');
    expect(data.company).toBeUndefined();
  });

  it("201 : la demande n'est pas perdue si le produit disparaît pendant l'envoi", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11 });
    prisma.quoteRequest.create
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('FK', {
          code: 'P2003',
          clientVersion: 'test',
        }),
      )
      .mockResolvedValueOnce(created);

    await post({ ...valid, productId: 11 }).expect(201);
    expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(2);
  });
});

// SST-21 : emails envoyés après l'enregistrement
describe('POST /quote-requests — emails (e2e)', () => {
  let app: INestApplication<App>;
  const mail = { send: vi.fn(), sstAddress: 'sst@example.com' };
  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  const valid = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Bonjour',
    gdprConsent: true,
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(MailService)
      .useValue(mail)
      // Ces tests envoient plus de 5 demandes : le rate limiting est testé à part
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication({ logger: false }); // l'échec logué ne pollue pas la sortie
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.quoteRequest.create.mockResolvedValue({ id: 7, status: 'NEW', createdAt: new Date() });
  });

  it('201 : envoie les 2 emails (SST puis client)', async () => {
    mail.send.mockResolvedValue(undefined);

    await request(app.getHttpServer()).post('/quote-requests').send(valid).expect(201);

    expect(mail.send).toHaveBeenCalledTimes(2);
    expect(mail.send.mock.calls.map(([m]) => m.to)).toEqual(['sst@example.com', 'jean@example.com']);
  });

  it("201 : la demande est enregistrée même si l'envoi d'email échoue", async () => {
    mail.send.mockRejectedValue(new Error('Resend indisponible'));

    const res = await request(app.getHttpServer()).post('/quote-requests').send(valid).expect(201);

    expect(res.body).toMatchObject({ id: 7, status: 'NEW' });
    expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(1);
  });
});
