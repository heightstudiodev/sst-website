import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { QuoteRequestsService } from './quote-requests.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

describe('QuoteRequestsService', () => {
  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  const service = new QuoteRequestsService(prisma as unknown as PrismaService);

  // satisfies : vérifie la forme sans faire de dto une « instance » du DTO
  const dto = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Bonjour',
    gdprConsent: true,
  } satisfies CreateQuoteRequestDto;

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.quoteRequest.create.mockResolvedValue({ id: 1, status: 'NEW' });
  });

  it('crée une demande générale sans chercher de produit', async () => {
    await service.create(dto);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
    expect(prisma.quoteRequest.create).toHaveBeenCalled();
  });

  it('crée une demande pour un produit visible', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11 });
    await service.create({ ...dto, productId: 11 });
    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 11, isVisible: true } }),
    );
    expect(prisma.quoteRequest.create).toHaveBeenCalled();
  });

  it('refuse un produit inexistant ou caché avec une 400', async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.create({ ...dto, productId: 999 })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
  });

  describe("produit supprimé entre la vérification et l'insertion", () => {
    const fkError = new Prisma.PrismaClientKnownRequestError(
      'Foreign key constraint violated',
      { code: 'P2003', clientVersion: 'test' },
    );

    it('enregistre quand même la demande, sans produit', async () => {
      prisma.product.findFirst.mockResolvedValue({ id: 11 });
      prisma.quoteRequest.create
        .mockRejectedValueOnce(fkError) // 1er essai : le produit a disparu
        .mockResolvedValueOnce({ id: 2, status: 'NEW' }); // 2e essai : sans produit

      await expect(service.create({ ...dto, productId: 11 })).resolves.toEqual({
        id: 2,
        status: 'NEW',
      });
      expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(2);
      expect(prisma.quoteRequest.create).toHaveBeenLastCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({ productId: expect.anything() }),
        }),
      );
    });

    it('ne masque pas les autres erreurs de la base', async () => {
      const otherError = new Error('connexion perdue');
      prisma.product.findFirst.mockResolvedValue({ id: 11 });
      prisma.quoteRequest.create.mockRejectedValueOnce(otherError);

      await expect(service.create({ ...dto, productId: 11 })).rejects.toBe(otherError);
      expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(1);
    });
  });
});
