import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Valeurs de test uniquement (pas de vrais secrets) : sans elles, l'API refuserait
    // de démarrer, en local comme en CI.
    env: { INTERNAL_API_TOKEN: 'test-internal-token', JWT_SECRET: 'test-jwt-secret' },
  },
});
