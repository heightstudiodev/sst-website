import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session-cookie';

// Contrôle OPTIMISTE : on regarde seulement si le cookie existe.
// La validité du jeton est vérifiée par getAdmin() → GET /auth/me → JwtAuthGuard.
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // /admin et ses sous-pages, SAUF /admin/login (sinon boucle infinie)
  matcher: ['/admin', '/admin/((?!login).*)'],
};
