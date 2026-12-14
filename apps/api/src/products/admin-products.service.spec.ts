import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AdminProductsService } from './admin-products.service.js';

// Fabrique une erreur Prisma comme celles que lève la vraie base
function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('erreur simulée', {
    code,
    clientVersion: 'test',
  });
}

describe('AdminProductsService', () => {
  const prisma = {
    product: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };
  const service = new AdminProductsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('findAll', () => {
    it('sans filtre : tous les produits (cachés compris), triés par nom puis id', async () => {
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result).toEqual({ items: [], total: 0, page: 1, limit: 20 });
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          skip: 0,
          take: 20,
        }),
      );
    });

    it('filtre par catégorie et visibilité ("false" = cachés)', async () => {
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);

      await service.findAll({ categoryId: 2, visible: 'false', page: 3, limit: 10 });

      const where = { categoryId: 2, isVisible: false };
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where, skip: 20, take: 10 }),
      );
      expect(prisma.product.count).toHaveBeenCalledWith({ where });
    });
  });

  describe('findOne', () => {
    it('404 si le produit est inconnu', async () => {
      prisma.product.findUnique.mockResolvedValue(null);
      await expect(service.findOne(9)).rejects.toThrow(NotFoundException);
    });

    it.each([0, -1, 3_000_000_000])('404 sans interroger la base pour un id %s', async (id) => {
      await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
      expect(prisma.product.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('génère le slug depuis le nom et cache le produit par défaut', async () => {
      prisma.product.create.mockResolvedValue({ id: 1 });

      await service.create({ name: 'Tôle laminée à chaud', categoryId: 2 });

      expect(prisma.product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            name: 'Tôle laminée à chaud',
            slug: 'tole-laminee-a-chaud',
            description: null,
            categoryId: 2,
            isVisible: false,
          },
        }),
      );
    });

    it('garde le slug fourni et la visibilité demandée', async () => {
      prisma.product.create.mockResolvedValue({ id: 1 });

      await service.create({ name: 'Fer plat', slug: 'fer-plat-40', categoryId: 2, isVisible: true });

      expect(prisma.product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ slug: 'fer-plat-40', isVisible: true }),
        }),
      );
    });

    it('coupe un slug généré trop long à 100 caractères, sans tiret final', async () => {
      prisma.product.create.mockResolvedValue({ id: 1 });
      const name = `${'a'.repeat(99)} bbbb`; // le 100e caractère du slug est un tiret

      await service.create({ name, categoryId: 2 });

      const { slug } = prisma.product.create.mock.calls[0][0].data;
      expect(slug).toBe('a'.repeat(99));
    });

    it('400 si aucun slug ne peut être tiré du nom', async () => {
      await expect(service.create({ name: '!!!', categoryId: 2 })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.product.create).not.toHaveBeenCalled();
    });

    it('P2002 (slug déjà pris) → 409 avec un message clair', async () => {
      prisma.product.create.mockRejectedValue(prismaError('P2002'));
      const promise = service.create({ name: 'Fer plat', categoryId: 2 });
      await expect(promise).rejects.toThrow(ConflictException);
      await expect(promise).rejects.toThrow('Ce slug est déjà utilisé');
    });

    it('P2003 (catégorie inexistante) → 400', async () => {
      prisma.product.create.mockRejectedValue(prismaError('P2003'));
      await expect(service.create({ name: 'Fer plat', categoryId: 999 })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('une autre erreur reste une vraie erreur', async () => {
      prisma.product.create.mockRejectedValue(new Error('base en panne'));
      await expect(service.create({ name: 'Fer plat', categoryId: 2 })).rejects.toThrow(
        'base en panne',
      );
    });
  });

  describe('update', () => {
    it('modification partielle : seuls les champs envoyés changent', async () => {
      prisma.product.update.mockResolvedValue({ id: 4 });

      await service.update(4, { name: 'Nouveau nom' });

      const { data } = prisma.product.update.mock.calls[0][0];
      // undefined = « ne touche pas » pour Prisma : le slug n'est PAS régénéré
      expect(data).toEqual({
        name: 'Nouveau nom',
        slug: undefined,
        description: undefined,
        categoryId: undefined,
        isVisible: undefined,
      });
    });

    it('rend un produit visible, puis le cache', async () => {
      prisma.product.update.mockResolvedValue({ id: 4 });

      await service.update(4, { isVisible: true });
      await service.update(4, { isVisible: false });

      expect(prisma.product.update.mock.calls[0][0].data.isVisible).toBe(true);
      expect(prisma.product.update.mock.calls[1][0].data.isVisible).toBe(false);
    });

    it('efface la description avec null', async () => {
      prisma.product.update.mockResolvedValue({ id: 4 });
      await service.update(4, { description: null });
      expect(prisma.product.update.mock.calls[0][0].data.description).toBeNull();
    });

    it.each(['name', 'slug', 'categoryId', 'isVisible'])('400 si %s vaut null', async (field) => {
      await expect(service.update(4, { [field]: null })).rejects.toThrow(BadRequestException);
      expect(prisma.product.update).not.toHaveBeenCalled();
    });

    it.each([
      ['P2002', ConflictException],
      ['P2003', BadRequestException],
      ['P2025', NotFoundException],
    ])('%s → %s', async (code, Exception) => {
      prisma.product.update.mockRejectedValue(prismaError(code));
      await expect(service.update(4, { slug: 'pris' })).rejects.toThrow(Exception);
    });
  });

  describe('images', () => {
    let dir: string;
    const previousUploadDir = process.env.UPLOAD_DIR;
    let png: Buffer;

    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), 'sst-uploads-'));
      process.env.UPLOAD_DIR = dir;
      // Une vraie image PNG, générée pour le test
      png = await sharp({
        create: { width: 40, height: 30, channels: 3, background: '#F2B01E' },
      })
        .png()
        .toBuffer();
    });

    afterAll(async () => {
      process.env.UPLOAD_DIR = previousUploadDir;
      await rm(dir, { recursive: true, force: true });
    });

    beforeEach(async () => {
      for (const f of await readdir(dir)) await rm(join(dir, f));
    });

    const file = (buffer: Buffer) => ({ buffer, size: buffer.length });

    it('accepte un PNG valide, écrit un WebP et enregistre son URL', async () => {
      prisma.product.findUnique.mockResolvedValue({ imageUrl: null });
      prisma.product.update.mockResolvedValue({ id: 4 });

      await service.setImage(4, file(png));

      const [written] = await readdir(dir);
      expect(written).toMatch(/^[0-9a-f-]{36}\.webp$/);
      const type = await fileTypeFromBuffer(await readFile(join(dir, written)));
      expect(type?.mime).toBe('image/webp');
      expect(prisma.product.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 4 }, data: { imageUrl: `/uploads/${written}` } }),
      );
    });

    it('supprime l’ancienne image après le remplacement', async () => {
      const old = '11111111-2222-3333-4444-555555555555.webp';
      await writeFile(join(dir, old), 'ancienne');
      prisma.product.findUnique.mockResolvedValue({ imageUrl: `/uploads/${old}` });
      prisma.product.update.mockResolvedValue({ id: 4 });

      await service.setImage(4, file(png));

      const files = await readdir(dir);
      expect(files).toHaveLength(1);
      expect(files).not.toContain(old);
    });

    it('refuse un SVG (400)', async () => {
      const svg = Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      );
      await expect(service.setImage(4, file(svg))).rejects.toThrow(BadRequestException);
      expect(await readdir(dir)).toEqual([]);
    });

    it('refuse un fichier texte renommé en .jpg (400)', async () => {
      const fakeJpg = Buffer.from('ceci est un texte, pas une photo');
      await expect(service.setImage(4, file(fakeJpg))).rejects.toThrow(
        'Format refusé',
      );
    });

    it('refuse un fichier de plus de 5 Mo (413)', async () => {
      const big = Buffer.alloc(5 * 1024 * 1024 + 1);
      await expect(service.setImage(4, file(big))).rejects.toThrow(PayloadTooLargeException);
    });

    it('400 « Image illisible » si le PNG est corrompu', async () => {
      const broken = Buffer.concat([png.subarray(0, 40), Buffer.alloc(200)]);
      await expect(service.setImage(4, file(broken))).rejects.toThrow('Image illisible');
    });

    it('400 si aucun fichier n’est envoyé', async () => {
      await expect(service.setImage(4, undefined)).rejects.toThrow(BadRequestException);
    });

    it('404 sans rien écrire si le produit n’existe pas', async () => {
      prisma.product.findUnique.mockResolvedValue(null);
      await expect(service.setImage(4, file(png))).rejects.toThrow(NotFoundException);
      expect(await readdir(dir)).toEqual([]);
    });

    it('retire l’image : base remise à null et fichier supprimé', async () => {
      const old = '11111111-2222-3333-4444-555555555555.webp';
      await writeFile(join(dir, old), 'ancienne');
      prisma.product.findUnique.mockResolvedValue({ imageUrl: `/uploads/${old}` });
      prisma.product.update.mockResolvedValue({ id: 4, imageUrl: null });

      await service.removeImage(4);

      expect(prisma.product.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { imageUrl: null } }),
      );
      expect(await readdir(dir)).toEqual([]);
    });

    it('ne supprime jamais un fichier dont le nom n’a pas été généré par l’API', async () => {
      await writeFile(join(dir, 'secret.txt'), 'à garder');
      prisma.product.findUnique.mockResolvedValue({ imageUrl: '/uploads/../secret.txt' });
      prisma.product.update.mockResolvedValue({ id: 4, imageUrl: null });

      await service.removeImage(4);

      expect(await readdir(dir)).toEqual(['secret.txt']);
    });
  });
});
