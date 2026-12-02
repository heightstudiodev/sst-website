import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;        // version texte : lue par les clients mail sans HTML, et moins « spam »
  replyTo?: string;
};

// Seul fichier de l'app qui connaît Resend. Les autres services injectent
// MailService : les tests le remplacent par un faux, et changer de fournisseur
// ne toucherait que ce fichier.
@Injectable()
export class MailService {
  private readonly resend: Resend;
  private readonly from: string;
  readonly sstAddress: string; // la boîte de SST qui reçoit les demandes

  constructor(config: ConfigService) {
    // getOrThrow : l'API refuse de démarrer si une variable manque,
    // plutôt que de découvrir en production que plus aucun email ne part.
    this.resend = new Resend(config.getOrThrow<string>('RESEND_API_KEY'));
    this.from = config.getOrThrow<string>('MAIL_FROM');
    this.sstAddress = config.getOrThrow<string>('MAIL_TO_SST');
  }

  async send(message: MailMessage): Promise<void> {
    // Resend ne lève PAS d'exception quand l'envoi est refusé (clé invalide,
    // adresse refusée…) : il renvoie { data: null, error }. On transforme ce cas
    // en exception pour que l'appelant n'ait qu'un seul type d'échec à gérer.
    const { error } = await this.resend.emails.send({ from: this.from, ...message });
    if (error) {
      throw new Error(`Resend a refusé l'email (${error.name}) : ${error.message}`);
    }
  }
}
