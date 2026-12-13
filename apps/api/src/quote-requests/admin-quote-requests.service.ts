import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { QuoteRequestStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ListQuoteRequestsQuery } from './dto/list-quote-requests.query.js';

// Plus grande valeur d'une colonne Int de PostgreSQL (entier 32 bits)
const MAX_INT32 = 2_147_483_647;

// Liste : de quoi repérer une demande d'un coup d'œil, sans le message (souvent long)
const LIST_SELECT = {
  id: true,
  name: true,
  company: true,
  email: true,
  phone: true,
  status: true,
  createdAt: true,
  product: { select: { id: true, name: true } },
} as const;

// Détail : tout ce qu'il faut pour traiter la demande
const DETAIL_SELECT = {
  id: true,
  name: true,
  company: true,
  email: true,
  phone: true,
  message: true,
  gdprConsent: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  product: { select: { id: true, name: true, slug: true } },
} as const;

// Service réservé à l'admin : les routes qui l'appellent sont protégées par JwtAuthGuard.
@Injectable()
export class AdminQuoteRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ status, page, limit }: ListQuoteRequestsQuery) {
    const where: Prisma.QuoteRequestWhereInput = status ? { status } : {};

    // Les 2 requêtes sont indépendantes : on les lance en même temps
    const [items, total] = await Promise.all([
      this.prisma.quoteRequest.findMany({
        where,
        // Plus récentes d'abord. L'id départage deux demandes créées à la même
        // milliseconde : sans lui, l'ordre pourrait changer d'une page à l'autre.
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit, // page 3 de 20 → on saute les 40 premières
        take: limit,
        select: LIST_SELECT,
      }),
      this.prisma.quoteRequest.count({ where }), // total (avec le filtre) pour afficher les pages
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: number) {
    // Un id hors limites ne peut pas exister : 404 directe, sans erreur Prisma
    const request =
      id < 1 || id > MAX_INT32
        ? null
        : await this.prisma.quoteRequest.findUnique({ where: { id }, select: DETAIL_SELECT });

    if (!request) {
      throw new NotFoundException(`Demande de devis ${id} introuvable`);
    }
    return request;
  }

  async updateStatus(id: number, status: QuoteRequestStatus) {
    if (id < 1 || id > MAX_INT32) {
      throw new NotFoundException(`Demande de devis ${id} introuvable`);
    }
    try {
      // Une seule requête : « modifie cette ligne » (updatedAt se met à jour tout seul)
      return await this.prisma.quoteRequest.update({
        where: { id },
        data: { status }, // seul champ modifiable
        select: DETAIL_SELECT,
      });
    } catch (error) {
      // P2025 = « enregistrement introuvable » : 404 propre au lieu d'une erreur 500
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(`Demande de devis ${id} introuvable`);
      }
      throw error; // toute autre erreur reste une vraie erreur
    }
  }
}
