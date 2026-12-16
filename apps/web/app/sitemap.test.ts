import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Pas d'appel à l'API en test : un faux catalogue
const { getCategories } = vi.hoisted(() => ({ getCategories: vi.fn() }));
vi.mock('@/lib/categories', () => ({ getCategories }));

// Même principe que robots.test.ts : variables d'abord, modules ensuite
async function loadSitemap(demo: string | undefined) {
  vi.stubEnv('NEXT_PUBLIC_DEMO', demo);
  vi.stubEnv('SITE_URL', 'https://sst.test');
  return (await import('./sitemap')).default();
}

describe('sitemap.xml', () => {
  beforeEach(() => {
    vi.resetModules();
    getCategories.mockReset();
    getCategories.mockResolvedValue([{ slug: 'tubes', products: [{ slug: 'tube-rond' }] }]);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('hors démo : pages fixes, catégories et produits', async () => {
    const urls = (await loadSitemap(undefined)).map((entry) => entry.url);

    expect(urls).toEqual([
      'https://sst.test',
      'https://sst.test/catalogue',
      'https://sst.test/devis',
      'https://sst.test/contact',
      'https://sst.test/mentions-legales',
      'https://sst.test/confidentialite',
      'https://sst.test/catalogue/tubes',
      'https://sst.test/produits/tube-rond',
    ]);
  });

  it("en démo : liste vide, sans appeler l'API", async () => {
    expect(await loadSitemap('true')).toEqual([]);
    expect(getCategories).not.toHaveBeenCalled();
  });
});
