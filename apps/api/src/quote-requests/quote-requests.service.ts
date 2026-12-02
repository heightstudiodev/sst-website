import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

@Injectable()
export class QuoteRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateQuoteRequestDto) {
    if (dto.productId !== undefined) {
      // Le produit doit exister ET être visible : un visiteur ne peut pas
      // demander un devis pour un produit caché du site public.
      const product = await this.prisma.product.findFirst({
        where: { id: dto.productId, isVisible: true },
        select: { id: true },
      });
      if (!product) {
        throw new BadRequestException('Produit concerné introuvable');
      }
    }

    // status (NEW) et createdAt sont remplis par la base
    return this.prisma.quoteRequest.create({
      data: dto,
      select: { id: true, status: true, createdAt: true },
    });
  }
}
