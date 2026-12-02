import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductsService } from './products.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('ProductsService.findVisibleById', () => {
  const prisma = { product: { findFirst: vi.fn() } };
  const service = new ProductsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('renvoie le produit visible (id, nom, slug)', async () => {
    const product = { id: 11, name: 'Fer plat', slug: 'fer-plat' };
    prisma.product.findFirst.mockResolvedValue(product);

    await expect(service.findVisibleById(11)).resolves.toEqual(product);
    expect(prisma.product.findFirst).toHaveBeenCalledWith({
      where: { id: 11, isVisible: true },
      select: { id: true, name: true, slug: true },
    });
  });

  it('lève une 404 si le produit est introuvable ou caché', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.findVisibleById(999)).rejects.toThrow(NotFoundException);
  });

  it.each([
    ['0', 0],
    ['négatif', -1],
    ['trop grand pour un Int PostgreSQL', 3_000_000_000],
  ])("lève une 404 sans interroger la base pour un id %s", async (_label, id) => {
    await expect(service.findVisibleById(id)).rejects.toThrow(NotFoundException);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
  });
});
