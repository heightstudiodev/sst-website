import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

// Ce que contient notre JWT (voir AuthService.login)
export interface AdminPayload {
  sub: number;
  email: string;
}

// Une requête qui a passé le guard porte l'admin connecté
export type AdminRequest = Request & { admin: AdminPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const token = extractBearerToken(req);
    if (!token) throw new UnauthorizedException('Connexion requise');

    try {
      // Vérifie la signature (JWT_SECRET) ET la date d'expiration
      const payload = await this.jwt.verifyAsync<AdminPayload>(token);
      req.admin = { sub: payload.sub, email: payload.email };
      return true;
    } catch {
      // Jeton falsifié, expiré ou illisible : même réponse
      throw new UnauthorizedException('Session invalide ou expirée');
    }
  }
}

function extractBearerToken(req: Request): string | undefined {
  const [type, token] = req.headers.authorization?.split(' ') ?? [];
  return type === 'Bearer' && token ? token : undefined;
}