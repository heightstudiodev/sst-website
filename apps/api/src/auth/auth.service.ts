import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  // Un faux hash, calculé une seule fois au démarrage (voir l'explication en dessous)
  private readonly dummyHash = argon2.hash('mot-de-passe-factice-jamais-utilise');

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginDto) {
    // 1. Chercher l'admin par email (même nettoyage que le script de création)
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    // 2. Vérifier le mot de passe, MÊME si l'admin n'existe pas
    const hash = admin?.passwordHash ?? (await this.dummyHash);
    const valid = await argon2.verify(hash, password);

    // 3. Une seule et même erreur dans les 2 cas d'échec
    if (!admin || !valid) {
      throw new UnauthorizedException('Identifiants invalides'); // → 401
    }

    // 4. Le badge : id et email, JAMAIS le mot de passe ni le hash
    const accessToken = await this.jwt.signAsync({ sub: admin.id, email: admin.email });
    return { accessToken };
  }
}