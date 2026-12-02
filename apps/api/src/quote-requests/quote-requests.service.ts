import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { MailService, type MailMessage } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuoteRequestDto } from './dto/create-quote-request.dto.js';
import { buildClientEmail, buildSstEmail } from './quote-request-emails.js';

// Ce que la route renvoie au visiteur (pas ses données personnelles)
const SELECT_CREATED = { id: true, status: true, createdAt: true } as const;

type CreatedQuoteRequest = Prisma.QuoteRequestGetPayload<{ select: typeof SELECT_CREATED }>;

// Les données d'une demande, sans le champ piège
type QuoteData = Omit<CreateQuoteRequestDto, 'website'>;

@Injectable()
export class QuoteRequestsService {
  private readonly logger = new Logger(QuoteRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async create(input: CreateQuoteRequestDto): Promise<CreatedQuoteRequest> {
    // website = honeypot : on le retire des données, il ne va jamais en base
    // (la colonne n'existe pas : Prisma refuserait la création).
    const { website, ...dto } = input;

    if (website) {
      // Seul un robot remplit ce champ invisible. On répond comme si tout
      // allait bien, pour qu'il ne comprenne pas qu'il a été repéré,
      // mais rien n'est enregistré ni envoyé. Pas de données perso dans le log.
      this.logger.warn('Honeypot rempli : demande de devis ignorée');
      return { id: 0, status: 'NEW', createdAt: new Date() };
    }

    let productName: string | undefined;
    if (dto.productId !== undefined) {
      // Le produit doit exister ET être visible : un visiteur ne peut pas
      // demander un devis pour un produit caché du site public.
      const product = await this.prisma.product.findFirst({
        where: { id: dto.productId, isVisible: true },
        select: { id: true, name: true }, // le nom sert dans les emails
      });
      if (!product) {
        throw new BadRequestException('Produit concerné introuvable');
      }
      productName = product.name;
    }

    const { created, withProduct } = await this.save(dto);

    // La demande est enregistrée : les emails ne peuvent plus la faire échouer
    await this.sendEmails(dto, created, withProduct ? productName : undefined);
    return created;
  }

  // Enregistre la demande. withProduct = false si le produit a disparu entre-temps.
  private async save(
    dto: QuoteData,
  ): Promise<{ created: CreatedQuoteRequest; withProduct: boolean }> {
    try {
      // status (NEW) et createdAt sont remplis par la base
      const created = await this.prisma.quoteRequest.create({
        data: dto,
        select: SELECT_CREATED,
      });
      return { created, withProduct: true };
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
        const created = await this.prisma.quoteRequest.create({
          data: withoutProduct,
          select: SELECT_CREATED,
        });
        return { created, withProduct: false };
      }
      throw error; // autre erreur : on ne la masque pas
    }
  }

  // Envoie les 2 emails en parallèle. Ne lève JAMAIS d'exception : un échec
  // est logué, et la demande (déjà enregistrée) est renvoyée quand même.
  private async sendEmails(
    dto: QuoteData,
    created: CreatedQuoteRequest,
    productName: string | undefined,
  ): Promise<void> {
    const data = {
      id: created.id,
      createdAt: created.createdAt,
      name: dto.name,
      company: dto.company,
      phone: dto.phone,
      email: dto.email,
      message: dto.message,
      productName,
    };

    // allSettled (et pas all) : attend les deux résultats même si l'un échoue
    const results = await Promise.allSettled([
      this.deliver(() => ({
        to: this.mail.sstAddress,
        replyTo: dto.email, // SST répond au client directement depuis sa boîte
        ...buildSstEmail(data),
      })),
      this.deliver(() => ({ to: dto.email, ...buildClientEmail(data) })),
    ]);

    const labels = ['à SST', 'au client'];
    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        // Pas d'email ni de nom dans le log : les données personnelles restent hors des logs
        const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
        this.logger.error(`Demande n°${created.id} : échec de l'email ${labels[i]} — ${reason}`);
      }
    });
  }

  // Construit puis envoie un email. Comme la fonction est async, une erreur
  // levée pendant la construction devient une promesse rejetée, que allSettled
  // intercepte : elle ne peut pas faire échouer la demande.
  private async deliver(build: () => MailMessage): Promise<void> {
    await this.mail.send(build());
  }
}
