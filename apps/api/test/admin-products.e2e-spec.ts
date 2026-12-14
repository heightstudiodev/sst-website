import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import sharp from 'sharp';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { MailService } from './../src/mail/mail.service.js';
import { setupApp } from './../src/setup-app.js';

// Le VRAI JwtAuthGuard et un VRAI jeton. Clé de test : voir vitest.config.e2e.ts
describe('/admin/products (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;
  let uploadDir: string;
  const previousUploadDir = process.env.UPLOAD_DIR;
  const prisma = {
    product: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  beforeAll(async () => {
    // Les images du test vont dans un dossier temporaire, jamais dans le dépôt
    uploadDir = await mkdtemp(join(tmpdir(), 'sst-e2e-uploads-'));
    process.env.UPLOAD_DIR = uploadDir;
  });

  afterAll(async () => {
    process.env.UPLOAD_DIR = previousUploadDir;
    await rm(uploadDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(0);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(MailService)
      .useValue({ send: vi.fn(), sstAddress: 'sst@example.com' })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    token = await moduleRef.get(JwtService, { strict: false }).signAsync({
      sub: 1,
      email: 'admin@sst.ma',
    });
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const valid = { name: 'Fer plat', categoryId: 2 };

  // Chaque nouvelle route, appelée sans jeton puis avec un faux jeton
  const routes = [
    ['GET', '/admin/products'],
    ['GET', '/admin/products/1'],
    ['POST', '/admin/products'],
    ['PATCH', '/admin/products/1'],
    ['PUT', '/admin/products/1/image'],
    ['DELETE', '/admin/products/1/image'],
  ] as const;
  const call = (method: (typeof routes)[number][0], path: string) => {
    const agent = http();
    switch (method) {
      case 'GET':
        return agent.get(path);
      case 'POST':
        return agent.post(path).send(valid);
      case 'PATCH':
        return agent.patch(path).send({ isVisible: true });
      case 'PUT':
        return agent.put(path);
      case 'DELETE':
        return agent.delete(path);
    }
  };

  describe('sans être connecté : tout est refusé (401)', () => {
    it.each(routes)('%s %s sans jeton', async (method, path) => {
      await call(method, path).expect(401);
    });

    it.each(routes)('%s %s avec un faux jeton', async (method, path) => {
      await call(method, path).set('Authorization', 'Bearer nimportequoi').expect(401);
    });

    it('et la base n’est jamais interrogée', async () => {
      for (const [method, path] of routes) await call(method, path);
      for (const fn of Object.values(prisma.product)) expect(fn).not.toHaveBeenCalled();
    });
  });

  describe('GET /admin/products', () => {
    it('renvoie la liste paginée', async () => {
      const res = await http().get('/admin/products').set(auth()).expect(200);
      expect(res.body).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    });

    it('filtre par catégorie et visibilité', async () => {
      await http().get('/admin/products?categoryId=3&visible=false').set(auth()).expect(200);
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { categoryId: 3, isVisible: false } }),
      );
    });

    it.each(['?visible=oui', '?categoryId=abc', '?limit=1000', '?page=0'])(
      'refuse un paramètre invalide (400) : %s',
      async (query) => {
        await http().get(`/admin/products${query}`).set(auth()).expect(400);
      },
    );
  });

  describe('POST /admin/products', () => {
    it('crée un produit', async () => {
      prisma.product.create.mockResolvedValue({ id: 7, slug: 'fer-plat' });
      const res = await http().post('/admin/products').set(auth()).send(valid).expect(201);
      expect(res.body).toEqual({ id: 7, slug: 'fer-plat' });
    });

    it.each([
      ['imageUrl', { imageUrl: 'https://pirate.example/x.svg' }],
      ['id', { id: 99 }],
    ])('400 si %s est envoyé dans le body (liste blanche)', async (_label, extra) => {
      await http().post('/admin/products').set(auth()).send({ ...valid, ...extra }).expect(400);
      expect(prisma.product.create).not.toHaveBeenCalled();
    });

    it.each(['Fer Plat', 'fer_plat', 'fer--plat', '-fer', 'é', '../etc'])(
      '400 sur un slug invalide : « %s »',
      async (slug) => {
        await http().post('/admin/products').set(auth()).send({ ...valid, slug }).expect(400);
        expect(prisma.product.create).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['sans nom', { categoryId: 2 }],
      ['nom trop court', { name: 'a', categoryId: 2 }],
      ['catégorie en texte', { name: 'Fer plat', categoryId: '2' }],
      ['visible en texte', { ...valid, isVisible: 'true' }],
    ])('400 : %s', async (_label, body) => {
      await http().post('/admin/products').set(auth()).send(body).expect(400);
    });
  });

  describe('PATCH /admin/products/:id', () => {
    it('modifie seulement les champs envoyés', async () => {
      prisma.product.update.mockResolvedValue({ id: 3, isVisible: true });
      await http().patch('/admin/products/3').set(auth()).send({ isVisible: true }).expect(200);
      expect(prisma.product.update.mock.calls[0][0].data).toMatchObject({ isVisible: true });
      // Pas de valeur par défaut recopiée par PartialType : le nom n'est pas touché
      expect(prisma.product.update.mock.calls[0][0].data.name).toBeUndefined();
    });

    it.each([{ imageUrl: '/uploads/x.webp' }, { id: 4 }])(
      '400 si un champ interdit est envoyé : %o',
      async (body) => {
        await http().patch('/admin/products/3').set(auth()).send(body).expect(400);
        expect(prisma.product.update).not.toHaveBeenCalled();
      },
    );
  });

  describe('PUT /admin/products/:id/image', () => {
    it('accepte un PNG et renvoie le produit mis à jour', async () => {
      const png = await sharp({
        create: { width: 20, height: 20, channels: 3, background: '#1F262D' },
      })
        .png()
        .toBuffer();
      prisma.product.findUnique.mockResolvedValue({ imageUrl: null });
      prisma.product.update.mockImplementation(({ data }) => Promise.resolve({ id: 3, ...data }));

      const res = await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('image', png, 'photo.png')
        .expect(200);
      expect(res.body.imageUrl).toMatch(/^\/uploads\/[0-9a-f-]{36}\.webp$/);
    });

    it('refuse un SVG déguisé en .jpg (400)', async () => {
      await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('image', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), {
          filename: 'photo.jpg',
          contentType: 'image/jpeg',
        })
        .expect(400);
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it('refuse un fichier de plus de 5 Mo (413)', async () => {
      await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), 'gros.png')
        .expect(413);
    });

    it('400 sans fichier', async () => {
      await http().put('/admin/products/3/image').set(auth()).expect(400);
    });
  });

  // SST-50 : revue de sécurité de l'upload. Chaque test prouve un point de la revue.
  describe('revue SST-50', () => {
    let png: Buffer;
    beforeAll(async () => {
      png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#000' } })
        .png()
        .toBuffer();
    });
    beforeEach(async () => {
      for (const f of await readdir(uploadDir)) await rm(join(uploadDir, f));
    });

    it('sans jeton, une vraie image est refusée (401) et rien n’est écrit', async () => {
      await http().put('/admin/products/3/image').attach('image', png, 'photo.png').expect(401);
      expect(await readdir(uploadDir)).toEqual([]);
      expect(prisma.product.findUnique).not.toHaveBeenCalled();
    });

    it('ignore le nom envoyé (« ../../evil.png ») : le fichier reçoit un UUID, dans le dossier', async () => {
      prisma.product.findUnique.mockResolvedValue({ imageUrl: null });
      prisma.product.update.mockImplementation(({ data }) => Promise.resolve({ id: 3, ...data }));

      await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('image', png, '../../evil.png')
        .expect(200);

      const files = await readdir(uploadDir);
      expect(files).toHaveLength(1);
      expect(files[0]).toMatch(/^[0-9a-f-]{36}\.webp$/);
    });

    it('refuse deux fichiers dans la même requête (400), sans rien écrire', async () => {
      await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('image', png, 'a.png')
        .attach('image', png, 'b.png')
        .expect(400);
      expect(await readdir(uploadDir)).toEqual([]);
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it('refuse un fichier envoyé sous un autre nom de champ (400)', async () => {
      await http()
        .put('/admin/products/3/image')
        .set(auth())
        .attach('avatar', png, 'photo.png')
        .expect(400);
      expect(await readdir(uploadDir)).toEqual([]);
    });

    it('PATCH : 400 si imageUrl est envoyé (seule la route d’upload la modifie)', async () => {
      await http()
        .patch('/admin/products/3')
        .set(auth())
        .send({ imageUrl: '/uploads/../../.env' })
        .expect(400);
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it('GET : 400 sur un paramètre d’URL inconnu (liste blanche des query aussi)', async () => {
      await http().get('/admin/products?isVisible=true').set(auth()).expect(400);
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    });

    it('GET : 400 si limit dépasse 100 (pas de liste géante)', async () => {
      await http().get('/admin/products?limit=101').set(auth()).expect(400);
    });

    it('413 sur un corps JSON de plus de 100 ko (limite par défaut d’Express)', async () => {
      await http()
        .post('/admin/products')
        .set(auth())
        .send({ ...valid, description: 'x'.repeat(200 * 1024) })
        .expect(413);
      expect(prisma.product.create).not.toHaveBeenCalled();
    });
  });
});
