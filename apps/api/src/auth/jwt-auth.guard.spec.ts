import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { JwtAuthGuard, type AdminRequest } from './jwt-auth.guard.js';

// VRAI JwtService avec une clé de test : on vérifie de vraies signatures
const jwt = new JwtService({ secret: 'cle-de-test' });
const guard = new JwtAuthGuard(jwt);
const payload = { sub: 1, email: 'admin@sst.ma' };

// Fabrique une fausse requête HTTP et le « contexte » que NestJS donnerait au guard
function contextWith(authorization?: string) {
  const req = { headers: { authorization } } as unknown as AdminRequest;
  const context = {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { req, context };
}

describe('JwtAuthGuard', () => {
  it('laisse passer un jeton valide et accroche l’admin à la requête', async () => {
    const token = await jwt.signAsync(payload, { expiresIn: '8h' });
    const { req, context } = contextWith(`Bearer ${token}`);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.admin).toEqual({ sub: 1, email: 'admin@sst.ma' });
  });

  it('refuse une requête sans jeton', async () => {
    const { context } = contextWith(undefined);

    await expect(guard.canActivate(context)).rejects.toThrow('Connexion requise');
  });

  it('refuse un en-tête qui n’est pas de type Bearer', async () => {
    const token = await jwt.signAsync(payload, { expiresIn: '8h' });
    const { context } = contextWith(`Basic ${token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('refuse un jeton signé avec une AUTRE clé (faux bracelet)', async () => {
    const forged = await new JwtService({ secret: 'cle-du-pirate' }).signAsync(payload, {
      expiresIn: '8h',
    });
    const { context } = contextWith(`Bearer ${forged}`);

    await expect(guard.canActivate(context)).rejects.toThrow('Session invalide ou expirée');
  });

  it('refuse un jeton expiré', async () => {
    const expired = await jwt.signAsync({ ...payload, exp: Math.floor(Date.now() / 1000) - 10 });
    const { context } = contextWith(`Bearer ${expired}`);

    await expect(guard.canActivate(context)).rejects.toThrow('Session invalide ou expirée');
  });

  it('refuse un jeton dont le contenu a été modifié (sub: 1 → 2)', async () => {
    const token = await jwt.signAsync(payload, { expiresIn: '8h' });
    const [header, , signature] = token.split('.');
    const fakePayload = Buffer.from(
      JSON.stringify({ sub: 2, email: 'admin@sst.ma', exp: Math.floor(Date.now() / 1000) + 3600 }),
    ).toString('base64url');
    const { context } = contextWith(`Bearer ${header}.${fakePayload}.${signature}`);

    await expect(guard.canActivate(context)).rejects.toThrow('Session invalide ou expirée');
  });
});