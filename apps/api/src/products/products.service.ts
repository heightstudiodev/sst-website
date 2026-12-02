import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// Plus grande valeur d'une colonne Int de PostgreSQL (entier 32 bits)
const MAX_INT32 = 2_147_483_647;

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

  // Version courte, pour la page de devis : juste de quoi afficher le nom.
  async findVisibleById(id: number) {
    // Hors des bornes d'une colonne Int PostgreSQL, Prisma planterait (500) :
    // un tel produit ne peut pas exister, on répond directement 404.
    if (id < 1 || id > MAX_INT32) {
      throw new NotFoundException(`Produit ${id} introuvable`);
    }
    const product = await this.prisma.product.findFirst({
      where: { id, isVisible: true },        // un produit caché n'est jamais proposé
      select: { id: true, name: true, slug: true },
    });
    if (!product) {
      throw new NotFoundException(`Produit ${id} introuvable`);
    }
    return product;
  }
}