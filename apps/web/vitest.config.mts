import { defineConfig } from 'vitest/config';

// Tests unitaires du site (fonctions serveur, sans navigateur).
export default defineConfig({
  // Résout l'alias « @/… » déclaré dans tsconfig.json
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**'],
  },
});
