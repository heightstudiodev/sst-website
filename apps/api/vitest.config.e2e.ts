import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Valeur de test uniquement (pas un vrai secret) : sans elle, l'API refuserait
    // de démarrer, en local comme en CI.
    env: { INTERNAL_API_TOKEN: 'test-internal-token' },
  },
});
