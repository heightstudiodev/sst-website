// Importe le décorateur qui rend la classe injectable par NestJS
import { Injectable } from '@nestjs/common';
// Importe le service Prisma (notre accès unique à la base)
import { PrismaService } from '../prisma/prisma.service.js';

// « NestJS peut créer cette classe et la donner à ceux qui en ont besoin »
@Injectable()
// export : le contrôleur pourra l'importer
export class CategoriesService {
  // Injection de dépendances : NestJS fournit le PrismaService.
  // « private readonly prisma » crée automatiquement this.prisma,
  // utilisable seulement dans cette classe et impossible à remplacer.
  constructor(private readonly prisma: PrismaService) {}

  // Méthode appelée par le contrôleur pour GET /categories
  findAll() {
    // Renvoie directement la Promise
    return this.prisma.category.findMany({   // plusieurs lignes de la table categories
      orderBy: { name: 'asc' },              // triées par nom, de A à Z
      select: {                              // seulement ces champs (rien d'autre ne sort)
        id: true,
        name: true,
        slug: true,
        description: true,
        products: {                          // inclut les produits de chaque catégorie (JOIN)
          where: { isVisible: true },        // uniquement les produits publiés
          orderBy: { name: 'asc' },          // produits triés par nom
          select: {                          // champs du produit à renvoyer
            id: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
          },
        },
      },
    });
  }
}