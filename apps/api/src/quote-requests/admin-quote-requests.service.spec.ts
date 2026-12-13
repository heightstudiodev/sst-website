import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AdminQuoteRequestsService } from './admin-quote-requests.service.js';

describe('AdminQuoteRequestsService', () => {
  const prisma = {
    quoteRequest: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  };
  const service = new AdminQuoteRequestsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('findAll', () => {
    it('sans filtre : toutes les demandes, les plus récentes d’abord, page 1', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([{ id: 2 }, { id: 1 }]);
      prisma.quoteRequest.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result).toEqual({ items: [{ id: 2 }, { id: 1 }], total: 2, page: 1, limit: 20 });
      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {},
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: 0,
          take: 20,
        }),
      );
    });

    it('filtre par statut, et le total tient compte du filtre', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([]);
      prisma.quoteRequest.count.mockResolvedValue(0);

      await service.findAll({ status: 'NEW', page: 1, limit: 20 });

      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { status: 'NEW' } }),
      );
      expect(prisma.quoteRequest.count).toHaveBeenCalledWith({ where: { status: 'NEW' } });
    });

    it('page 3 de 20 : saute les 40 premières demandes', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([]);
      prisma.quoteRequest.count.mockResolvedValue(0);

      await service.findAll({ page: 3, limit: 20 });

      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 40, take: 20 }),
      );
    });

    it('ne renvoie pas le message dans la liste', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([]);
      prisma.quoteRequest.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 20 });

      const { select } = prisma.quoteRequest.findMany.mock.calls[0][0];
      expect(select).not.toHaveProperty('message');
    });
  });

  describe('findOne', () => {
    it('renvoie la demande', async () => {
      prisma.quoteRequest.findUnique.mockResolvedValue({ id: 5, name: 'Jean' });

      await expect(service.findOne(5)).resolves.toEqual({ id: 5, name: 'Jean' });
    });

    it('lève une 404 si la demande n’existe pas', async () => {
      prisma.quoteRequest.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('lève une 404 sans interroger la base si l’id est hors limites', async () => {
      await expect(service.findOne(2_147_483_648)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(0)).rejects.toThrow(NotFoundException);
      expect(prisma.quoteRequest.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('change uniquement le statut', async () => {
      prisma.quoteRequest.update.mockResolvedValue({ id: 5, status: 'DONE' });

      await expect(service.updateStatus(5, 'DONE')).resolves.toEqual({ id: 5, status: 'DONE' });
      expect(prisma.quoteRequest.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 5 }, data: { status: 'DONE' } }),
      );
    });

    it('lève une 404 si Prisma répond « introuvable » (P2025)', async () => {
      prisma.quoteRequest.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: 'test',
        }),
      );

      await expect(service.updateStatus(999, 'DONE')).rejects.toThrow(NotFoundException);
    });

    it('laisse passer les autres erreurs (ce n’est pas une 404)', async () => {
      prisma.quoteRequest.update.mockRejectedValue(new Error('connexion perdue'));

      await expect(service.updateStatus(5, 'DONE')).rejects.toThrow('connexion perdue');
    });
  });
});
