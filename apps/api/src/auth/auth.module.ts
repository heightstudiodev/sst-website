import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from '../prisma/prisma.module.js';
import { makeQuoteTracker } from '../quote-requests/quote-throttle.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Module({
  imports: [
    PrismaModule,
    // registerAsync : la clé est lue via ConfigService, une fois le .env chargé
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'), // l'API refuse de démarrer sans clé
        signOptions: { expiresIn: '8h' },                // le badge expire après 8 h
      }),
    }),
    // 5 essais de connexion par visiteur toutes les 15 minutes
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [{ ttl: 15 * 60_000, limit: 5 }],
        // Même règle que les devis : la vraie IP du visiteur, pas celle du serveur Next
        getTracker: makeQuoteTracker(config.getOrThrow<string>('INTERNAL_API_TOKEN')),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [JwtAuthGuard, JwtModule], 
})
export class AuthModule {}