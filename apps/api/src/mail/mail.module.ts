import { Module } from '@nestjs/common';
import { MailService } from './mail.service.js';

// Pas global : chaque module qui envoie des emails importe MailModule.
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
