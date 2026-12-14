import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQuery } from './dto/list-products.query.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import { slugify } from './slugify.js';
import { UPLOADS_URL_PREFIX, getUploadDir } from './upload-dir.js';

// Plus grande valeur d'une colonne Int de PostgreSQL (entier 32 bits)
const MAX_INT32 = 2_147_483_647;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo
// Types acceptés, reconnus par leur CONTENU (pas par l'extension ni le Content-Type).
// Pas de SVG (peut contenir du JavaScript), pas de GIF ni de PDF.
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
// Plafond de pixels : un PNG de 5 Mo peut décrire une image géante (« bombe de
// décompression ») qui ferait exploser la mémoire. 40 Mpx = 8000 × 5000.
const MAX_INPUT_PIXELS = 40_000_000;
// Seuls les noms que NOUS générons sont supprimables (voir deleteImageFile)
const GENERATED_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

// Ce que multer nous donne (stockage en mémoire) : on n'utilise que ces champs
export type UploadedImage = { buffer: Buffer; size: number };

const PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageUrl: true,
  isVisible: true,
  categoryId: true,
  category: { select: { id: true, name: true } },
  createdAt: true,
  updatedAt: true,
} as const;

// Service réservé à l'admin : les routes qui l'appellent sont protégées par JwtAuthGuard.
@Injectable()
export class AdminProductsService {
  private readonly logger = new Logger(AdminProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll({ categoryId, visible, page, limit }: ListProductsQuery) {
    const where: Prisma.ProductWhereInput = {};
    if (categoryId !== undefined) where.categoryId = categoryId;
    if (visible !== undefined) where.isVisible = visible === 'true';

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        // L'id départage deux produits du même nom : ordre stable d'une page à l'autre
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: PRODUCT_SELECT,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: number) {
    const product = isValidId(id)
      ? await this.prisma.product.findUnique({ where: { id }, select: PRODUCT_SELECT })
      : null;
    if (!product) throw notFound(id);
    return product;
  }

  async create(dto: CreateProductDto) {
    // Slug absent : généré depuis le nom, coupé à 100 caractères (limite du DTO)
    const slug = dto.slug ?? slugify(dto.name).slice(0, 100).replace(/-+$/, '');
    if (slug.length < 2) {
      throw new BadRequestException(
        'Impossible de générer un slug depuis ce nom : indiquez-le vous-même',
      );
    }

    try {
      return await this.prisma.product.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description ?? null,
          categoryId: dto.categoryId,
          isVisible: dto.isVisible ?? false, // caché par défaut (cahier des charges)
        },
        select: PRODUCT_SELECT,
      });
    } catch (error) {
      throw translatePrismaError(error, undefined);
    }
  }

  async update(id: number, dto: UpdateProductDto) {
    if (!isValidId(id)) throw notFound(id);

    // @IsOptional laisse passer null : seul la description peut être effacée.
    // Sans ce contrôle, Prisma refuserait null sur une colonne obligatoire (500).
    for (const field of ['name', 'slug', 'categoryId', 'isVisible'] as const) {
      if (dto[field] === null) throw new BadRequestException(`${field} ne peut pas être vide`);
    }

    // Changer le nom NE régénère PAS le slug : les liens déjà partagés restent valides.
    // On recopie champ par champ : jamais l'objet reçu tel quel.
    try {
      return await this.prisma.product.update({
        where: { id },
        data: {
          name: dto.name,
          slug: dto.slug,
          description: dto.description,
          categoryId: dto.categoryId,
          isVisible: dto.isVisible,
        },
        select: PRODUCT_SELECT,
      });
    } catch (error) {
      throw translatePrismaError(error, id);
    }
  }

  async setImage(id: number, file: UploadedImage | undefined) {
    if (!isValidId(id)) throw notFound(id);
    if (!file) throw new BadRequestException('Aucune image reçue (champ « image »)');
    // Déjà limité par multer ; on revérifie ici pour ne pas dépendre de sa configuration
    if (file.size > MAX_IMAGE_BYTES || file.buffer.length > MAX_IMAGE_BYTES) {
      throw new PayloadTooLargeException('Image trop lourde (5 Mo maximum)');
    }

    // 1) Le vrai type, lu dans les premiers octets du fichier
    const type = await fileTypeFromBuffer(file.buffer);
    if (!type || !ALLOWED_IMAGE_TYPES.has(type.mime)) {
      throw new BadRequestException('Format refusé : JPEG, PNG ou WebP uniquement');
    }

    // 2) Ré-encodage complet en WebP : retire les métadonnées (EXIF, GPS…) et
    //    détruit tout contenu caché, car on ne garde que les pixels
    let webp: Buffer;
    try {
      webp = await sharp(file.buffer, { limitInputPixels: MAX_INPUT_PIXELS })
        .rotate() // applique l'orientation EXIF avant de la supprimer
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
    } catch {
      throw new BadRequestException('Image illisible');
    }

    // Le produit existe-t-il ? On vérifie AVANT d'écrire, pour ne pas laisser de fichier orphelin
    const current = await this.prisma.product.findUnique({
      where: { id },
      select: { imageUrl: true },
    });
    if (!current) throw notFound(id);

    // 3) Nom généré par nous, jamais celui envoyé (pas de ../, pas d'écrasement)
    const filename = `${randomUUID()}.webp`;
    const path = join(getUploadDir(), filename);
    await writeFile(path, webp);

    let product;
    try {
      product = await this.prisma.product.update({
        where: { id },
        data: { imageUrl: `${UPLOADS_URL_PREFIX}${filename}` },
        select: PRODUCT_SELECT,
      });
    } catch (error) {
      await rm(path, { force: true }); // la base n'a pas suivi : on retire le fichier
      throw translatePrismaError(error, id);
    }

    // 5) L'ancienne image ne sert plus
    await this.deleteImageFile(current.imageUrl);
    return product;
  }

  async removeImage(id: number) {
    if (!isValidId(id)) throw notFound(id);
    const current = await this.prisma.product.findUnique({
      where: { id },
      select: { imageUrl: true },
    });
    if (!current) throw notFound(id);

    let product;
    try {
      product = await this.prisma.product.update({
        where: { id },
        data: { imageUrl: null },
        select: PRODUCT_SELECT,
      });
    } catch (error) {
      throw translatePrismaError(error, id); // supprimé entre-temps : 404, pas 500
    }
    await this.deleteImageFile(current.imageUrl);
    return product;
  }

  // Le nom vient de la BASE (jamais du client), et on n'en garde que le basename :
  // impossible de remonter dans l'arborescence (../../.env).
  private async deleteImageFile(imageUrl: string | null) {
    if (!imageUrl?.startsWith(UPLOADS_URL_PREFIX)) return;
    const filename = basename(imageUrl);
    if (!GENERATED_FILENAME.test(filename)) return;
    try {
      await rm(join(getUploadDir(), filename), { force: true });
    } catch (error) {
      // Un fichier qui reste n'empêche pas l'opération de réussir : on le signale seulement
      this.logger.warn(`Suppression de ${filename} impossible : ${String(error)}`);
    }
  }
}

function isValidId(id: number): boolean {
  // Hors des bornes d'une colonne Int, Prisma planterait (500) : le produit ne peut pas exister
  return id >= 1 && id <= MAX_INT32;
}

function notFound(id: number) {
  return new NotFoundException(`Produit ${id} introuvable`);
}

// Codes Prisma → réponses HTTP claires, au lieu d'une erreur 500
function translatePrismaError(error: unknown, id: number | undefined): unknown {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return error;
  switch (error.code) {
    case 'P2002': // contrainte unique : le seul champ unique modifiable est le slug
      return new ConflictException('Ce slug est déjà utilisé par un autre produit');
    case 'P2003': // clé étrangère : la catégorie n'existe pas
      return new BadRequestException("Cette catégorie n'existe pas");
    case 'P2025': // enregistrement introuvable
      return id === undefined ? error : notFound(id);
    default:
      return error;
  }
}
