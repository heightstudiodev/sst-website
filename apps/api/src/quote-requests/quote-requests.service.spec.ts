import { BadRequestException, Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { QuoteRequestsService } from './quote-requests.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { MailService } from '../mail/mail.service.js';
import type { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

describe('QuoteRequestsService', () => {
  const prisma = {
    product: { findFirst: vi.fn() },
    quoteRequest: { create: vi.fn() },
  };
  // Faux MailService : aucun email réel n'est envoyé
  const mail = { send: vi.fn(), sstAddress: 'sst@example.com' };
  const service = new QuoteRequestsService(
    prisma as unknown as PrismaService,
    mail as unknown as MailService,
  );

  // satisfies : vérifie la forme sans faire de dto une « instance » du DTO
  const dto = {
    name: 'Jean Dupont',
    phone: '06 12 34 56 78',
    email: 'jean@example.com',
    message: 'Merci de chiffrer 10 poutrelles',
    gdprConsent: true,
  } satisfies CreateQuoteRequestDto;

  let errorSpy: ReturnType<typeof vi.spyOn>;

  const created = { id: 1, status: 'NEW', createdAt: new Date('2026-12-02T10:00:00Z') };

  beforeEach(() => {
    vi.resetAllMocks();
    prisma.quoteRequest.create.mockResolvedValue(created);
    mail.send.mockResolvedValue(undefined);
    // Le Logger de Nest est espionné : on vérifie ce qu'il reçoit sans polluer la sortie
    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crée une demande générale sans chercher de produit', async () => {
    await expect(service.create(dto)).resolves.toBe(created);
    expect(prisma.product.findFirst).not.toHaveBeenCalled();
    expect(prisma.quoteRequest.create).toHaveBeenCalled();
  });

  it('crée une demande pour un produit visible', async () => {
    prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat' });
    await service.create({ ...dto, productId: 11 });
    expect(prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 11, isVisible: true } }),
    );
    expect(prisma.quoteRequest.create).toHaveBeenCalled();
  });

  it('refuse un produit inexistant ou caché avec une 400, sans envoyer d’email', async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    await expect(service.create({ ...dto, productId: 999 })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  describe('honeypot (anti-spam)', () => {
    it("ignore la demande si le champ piège est rempli : rien en base, aucun email", async () => {
      const result = await service.create({ ...dto, website: 'https://spam.example' });

      expect(result).toMatchObject({ status: 'NEW' }); // même forme qu'une vraie création
      expect(prisma.product.findFirst).not.toHaveBeenCalled();
      expect(prisma.quoteRequest.create).not.toHaveBeenCalled();
      expect(mail.send).not.toHaveBeenCalled();
    });

    it("n'envoie jamais le champ piège à Prisma", async () => {
      await service.create({ ...dto, website: undefined });

      expect(prisma.quoteRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.not.objectContaining({ website: expect.anything() }) }),
      );
      expect(prisma.quoteRequest.create.mock.calls[0][0].data).not.toHaveProperty('website');
    });
  });

  describe('emails', () => {
    it('envoie le détail à SST et un accusé de réception au client', async () => {
      prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat' });

      await service.create({ ...dto, company: 'ACME', productId: 11 });

      expect(mail.send).toHaveBeenCalledTimes(2);
      const [toSst] = mail.send.mock.calls[0];
      const [toClient] = mail.send.mock.calls[1];

      // À SST : sa boîte, réponse directe au client, tout le détail
      expect(toSst.to).toBe('sst@example.com');
      expect(toSst.replyTo).toBe('jean@example.com');
      expect(toSst.subject).toContain('n°1');
      for (const value of ['Jean Dupont', 'ACME', '06 12 34 56 78', 'jean@example.com', 'Merci de chiffrer 10 poutrelles', 'Fer plat']) {
        expect(toSst.html).toContain(value);
        expect(toSst.text).toContain(value);
      }

      // Au client : son adresse, le numéro et le produit, mais pas son message
      expect(toClient.to).toBe('jean@example.com');
      expect(toClient.html).toContain('Jean Dupont');
      expect(toClient.html).toContain('n°1');
      expect(toClient.html).toContain('Fer plat');
      expect(toClient.html).not.toContain('Merci de chiffrer');
    });

    it('enregistre et renvoie la demande même si les 2 envois échouent', async () => {
      mail.send.mockRejectedValue(new Error('Resend indisponible'));

      await expect(service.create(dto)).resolves.toBe(created);
      expect(prisma.quoteRequest.create).toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledTimes(2);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining("Demande n°1 : échec de l'email à SST — Resend indisponible"),
      );
    });

    it("envoie quand même l'autre email si un seul envoi échoue", async () => {
      mail.send
        .mockRejectedValueOnce(new Error('boîte SST pleine'))
        .mockResolvedValueOnce(undefined);

      await expect(service.create(dto)).resolves.toBe(created);
      expect(mail.send).toHaveBeenCalledTimes(2);
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it("ne met pas l'email ni le nom du client dans les logs (RGPD)", async () => {
      mail.send.mockRejectedValue(new Error('refusé'));

      await service.create(dto);

      const logged = errorSpy.mock.calls.flat().join(' ');
      expect(logged).not.toContain('jean@example.com');
      expect(logged).not.toContain('Jean Dupont');
    });
  });

  describe("produit supprimé entre la vérification et l'insertion", () => {
    const fkError = new Prisma.PrismaClientKnownRequestError(
      'Foreign key constraint violated',
      { code: 'P2003', clientVersion: 'test' },
    );

    it('enregistre quand même la demande, sans produit (ni dans les emails)', async () => {
      const createdWithoutProduct = { ...created, id: 2 };
      prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat' });
      prisma.quoteRequest.create
        .mockRejectedValueOnce(fkError) // 1er essai : le produit a disparu
        .mockResolvedValueOnce(createdWithoutProduct); // 2e essai : sans produit

      await expect(service.create({ ...dto, productId: 11 })).resolves.toBe(
        createdWithoutProduct,
      );
      expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(2);
      expect(prisma.quoteRequest.create).toHaveBeenLastCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({ productId: expect.anything() }),
        }),
      );
      // Le produit n'est plus lié : les emails parlent d'une demande générale
      expect(mail.send.mock.calls[0][0].html).not.toContain('Fer plat');
    });

    it('ne masque pas les autres erreurs de la base', async () => {
      const otherError = new Error('connexion perdue');
      prisma.product.findFirst.mockResolvedValue({ id: 11, name: 'Fer plat' });
      prisma.quoteRequest.create.mockRejectedValueOnce(otherError);

      await expect(service.create({ ...dto, productId: 11 })).rejects.toBe(otherError);
      expect(prisma.quoteRequest.create).toHaveBeenCalledTimes(1);
      expect(mail.send).not.toHaveBeenCalled();
    });
  });
});
