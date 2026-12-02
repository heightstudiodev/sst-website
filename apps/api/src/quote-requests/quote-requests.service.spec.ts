import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteRequestsService } from './quote-requests.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

describe('QuoteRequestsService', () => {
  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  const service = new QuoteRequestsService(prisma as unknown as PrismaService);

  const dto: CreateQuoteRequestDto = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Bonjour',
    gdprConsent: true,
  };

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
});
