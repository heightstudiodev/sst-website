import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// IS_DEMO est calculé au chargement de lib/seo.ts : on fixe les variables PUIS on
// recharge les modules, pour chaque cas.
async function loadRobots(demo: string | undefined) {
  vi.stubEnv('NEXT_PUBLIC_DEMO', demo);
  vi.stubEnv('SITE_URL', 'https://sst.test');
  return (await import('./robots')).default();
}

describe('robots.txt', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllEnvs());

  // « false », « 1 » ou vide ne doivent pas activer la démo par erreur
  it.each([undefined, '', 'false', '1'])('hors démo (%j) : site indexable sauf /admin', async (demo) => {
    expect(await loadRobots(demo)).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: '/admin' },
      sitemap: 'https://sst.test/sitemap.xml',
    });
  });

  it('en démo : exploration permise (pour lire le noindex) et aucun sitemap annoncé', async () => {
    expect(await loadRobots('true')).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    });
  });
});
