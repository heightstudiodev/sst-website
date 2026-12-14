import type { NextConfig } from "next";

// Adresse de l'API, lue côté serveur seulement (jamais NEXT_PUBLIC_) : elle peut
// être privée en production. Les rewrites sont calculés au build : API_URL doit
// donc exister au moment du `next build`.
const apiUrl = process.env.API_URL;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Photos des produits : le navigateur demande /uploads/<uuid>.webp au SITE, qui
  // relaie à l'API. L'adresse de l'API n'apparaît jamais côté navigateur, et
  // next/image les traite comme des images locales (pas de remotePatterns vers
  // localhost, pas de dangerouslyAllowLocalIP). « :file » = un seul segment.
  async rewrites() {
    if (!apiUrl) return [];
    return [{ source: "/uploads/:file", destination: `${apiUrl}/uploads/:file` }];
  },
  images: {
    // Seules ces images locales peuvent passer par l'optimiseur, sans paramètre
    // de requête. Next ajoute tout seul celles importées en statique (public/images).
    localPatterns: [{ pathname: "/uploads/**", search: "" }],
  },
  experimental: {
    serverActions: {
      // 1 Mo par défaut : trop peu pour une photo. 5 Mo (limite de l'API) + marge
      // pour l'enveloppe multipart. Le proxy (proxy.ts) accepte 10 Mo par défaut.
      bodySizeLimit: '6mb',
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
