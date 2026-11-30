import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, isVisible: true },      // le slug demandé ET publié
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        category: { select: { name: true, slug: true } }, // sa catégorie
      },
    });
    if (!product) {
      // NestJS transforme cette exception en réponse 404 automatiquement
      throw new NotFoundException(`Produit « ${slug} » introuvable`);
    }
    return product;
  }
}