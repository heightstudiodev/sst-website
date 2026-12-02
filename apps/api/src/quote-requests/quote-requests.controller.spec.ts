import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { describe, expect, it, vi } from 'vitest';
import { QuoteRequestsController } from './quote-requests.controller.js';
import { QuoteRequestsService } from './quote-requests.service.js';
import type { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

describe('QuoteRequestsController', () => {
  it('transmet la demande au service et renvoie sa réponse', async () => {
    const created = { id: 1, status: 'NEW', createdAt: new Date() };
    // Faux service : on vérifie seulement que le contrôleur l'appelle bien
    const service = { create: vi.fn().mockResolvedValue(created) };

    const moduleRef = await Test.createTestingModule({
      controllers: [QuoteRequestsController],
      providers: [{ provide: QuoteRequestsService, useValue: service }],
    })
      // Le rate limiting est testé en e2e : ici, on ne teste que le contrôleur
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    const controller = moduleRef.get(QuoteRequestsController);

    const dto: CreateQuoteRequestDto = {
      name: 'Jean Dupont',
      phone: '06 12 34 56 78',
      email: 'jean@example.com',
      message: 'Bonjour',
      gdprConsent: true,
    };

    await expect(controller.create(dto)).resolves.toBe(created);
    expect(service.create).toHaveBeenCalledWith(dto);
  });
});
