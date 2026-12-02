import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';

// Ce que la route renvoie au visiteur (pas ses données personnelles)
const SELECT_CREATED = { id: true, status: true, createdAt: true } as const;

@Injectable()
export class QuoteRequestsService {
  private readonly logger = new Logger(QuoteRequestsService.name);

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

    try {
      // status (NEW) et createdAt sont remplis par la base
      return await this.prisma.quoteRequest.create({
        data: dto,
        select: SELECT_CREATED,
      });
    } catch (error) {
      // P2003 = clé étrangère invalide : le produit a été supprimé entre la
      // vérification ci-dessus et l'insertion. Une demande n'est jamais perdue
      // (cahier des charges) : on l'enregistre sans produit, comme le ferait
      // onDelete: SetNull si la suppression était arrivée juste après.
      if (
        dto.productId !== undefined &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        this.logger.warn(
          `Produit ${dto.productId} supprimé pendant l'envoi : demande enregistrée sans produit`,
        );
        // On retire productId et on garde tous les autres champs
        const { productId: _deletedProduct, ...withoutProduct } = dto;
        return this.prisma.quoteRequest.create({
          data: withoutProduct,
          select: SELECT_CREATED,
        });
      }
      throw error; // autre erreur : on ne la masque pas
    }
  }
}
