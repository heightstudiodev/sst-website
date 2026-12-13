import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { QuoteRequestsController } from './quote-requests.controller.js';
import { AdminQuoteRequestsController } from './admin-quote-requests.controller.js';
import { AdminQuoteRequestsService } from './admin-quote-requests.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { QuoteRequestsService } from './quote-requests.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MailModule } from '../mail/mail.module.js';
import { QUOTE_THROTTLE, makeQuoteTracker } from './quote-throttle.js';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    AuthModule, // fournit JwtAuthGuard (et le JwtService dont il a besoin) aux routes admin
    // forRootAsync (et pas forRoot) : le jeton est lu avec ConfigService, une
    // fois le .env chargé. getOrThrow : l'API refuse de démarrer s'il manque.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [QUOTE_THROTTLE],
        getTracker: makeQuoteTracker(config.getOrThrow<string>('INTERNAL_API_TOKEN')),
      }),
    }),
  ],
  controllers: [QuoteRequestsController, AdminQuoteRequestsController],
  providers: [QuoteRequestsService, AdminQuoteRequestsService],
})
export class QuoteRequestsModule {}
