import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { QuoteRequestStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toCsv } from './csv.js';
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

// Plafond de l'export : au-delà, le fichier (construit en mémoire) deviendrait trop lourd.
// 5 000 demandes, c'est des années d'activité pour SST.
export const MAX_EXPORT_ROWS = 5000;

// Libellés français, comme dans l'admin (apps/web/lib/quote-requests.ts)
const STATUS_LABELS: Record<QuoteRequestStatus, string> = {
  NEW: 'Nouveau',
  IN_PROGRESS: 'En cours',
  DONE: 'Traité',
};

const EXPORT_HEADER = [
  'Numéro',
  'Date',
  'Statut',
  'Nom',
  'Société',
  'Email',
  'Téléphone',
  'Produit',
  'Message',
  'Consentement RGPD',
];

// Heure de Paris, quel que soit le fuseau du serveur (souvent UTC en production)
const parisParts = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function part(date: Date, type: Intl.DateTimeFormatPartTypes): string {
  return parisParts.formatToParts(date).find((p) => p.type === type)?.value ?? '';
}

// AAAA-MM-JJ HH:mm : triable, et reconnu comme une date par Excel
export function formatParisDateTime(date: Date): string {
  return `${formatParisDate(date)} ${part(date, 'hour')}:${part(date, 'minute')}`;
}

// AAAA-MM-JJ (pour le nom du fichier)
export function formatParisDate(date: Date): string {
  return `${part(date, 'year')}-${part(date, 'month')}-${part(date, 'day')}`;
}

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

  // Toutes les demandes du filtre (plafonnées), en CSV prêt pour Excel
  async exportCsv(status?: QuoteRequestStatus): Promise<string> {
    const requests = await this.prisma.quoteRequest.findMany({
      where: status ? { status } : {}, // même filtre que la liste
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: MAX_EXPORT_ROWS,
      select: {
        id: true,
        createdAt: true,
        status: true,
        name: true,
        company: true,
        email: true,
        phone: true,
        product: { select: { name: true } },
        message: true,
        gdprConsent: true,
      },
    });

    const rows = requests.map((r) => [
      String(r.id),
      formatParisDateTime(r.createdAt),
      STATUS_LABELS[r.status],
      r.name,
      r.company ?? '',
      r.email,
      r.phone,
      r.product?.name ?? '', // vide = demande générale (ou produit supprimé depuis)
      r.message,
      r.gdprConsent ? 'Oui' : 'Non',
    ]);
    return toCsv([EXPORT_HEADER, ...rows]);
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
