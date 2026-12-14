import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import {
  AdminQuoteRequestsService,
  MAX_EXPORT_ROWS,
  formatParisDateTime,
} from './admin-quote-requests.service.js';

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

  describe('exportCsv', () => {
    const row = {
      id: 12,
      createdAt: new Date('2026-07-14T08:05:00Z'), // 10:05 à Paris (heure d'été)
      status: 'IN_PROGRESS',
      name: 'Jean Dupont',
      company: null,
      email: 'jean@example.com',
      phone: '+33 6 12 34 56 78',
      product: { name: 'Tôle laminée' },
      message: '=1+1\nmerci',
      gdprConsent: true,
    };

    it('transmet le filtre, trie du plus récent au plus ancien et plafonne', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([]);

      await service.exportCsv('NEW');

      expect(prisma.quoteRequest.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'NEW' },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: MAX_EXPORT_ROWS,
        }),
      );
      expect(MAX_EXPORT_ROWS).toBe(5000);
    });

    it('sans filtre : toutes les demandes', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([]);
      await service.exportCsv();
      expect(prisma.quoteRequest.findMany.mock.calls[0][0].where).toEqual({});
    });

    it('produit l’en-tête et une ligne par demande, en français', async () => {
      prisma.quoteRequest.findMany.mockResolvedValue([row]);

      const lines = (await service.exportCsv()).replace('\uFEFF', '').split('\r\n');

      expect(lines[0]).toBe(
        '"Numéro";"Date";"Statut";"Nom";"Société";"Email";"Téléphone";"Produit";"Message";"Consentement RGPD"',
      );
      expect(lines[1]).toBe(
        '"12";"2026-07-14 10:05";"En cours";"Jean Dupont";"";"jean@example.com";"+33 6 12 34 56 78";"Tôle laminée";"\'=1+1\nmerci";"Oui"',
      );
    });

    it('date à l’heure de Paris, en hiver aussi', () => {
      expect(formatParisDateTime(new Date('2026-01-05T23:30:00Z'))).toBe('2026-01-06 00:30');
    });
  });
});
